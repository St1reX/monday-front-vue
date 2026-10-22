import { computed, onMounted, ref } from 'vue'

import { statusesApiClient } from '@/api/statuses/StatusesApiClient'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

type DepartmentStatusGroup = {
  departmentId: number | null
  departmentName: string
  statuses: StatusResponse[]
}

type ScopeStatusGroup = {
  scope: string
  label: string
  departments: DepartmentStatusGroup[]
}

const scopeLabels: Record<string, string> = {
  department_item: 'Pozycje działowe',
  department_order: 'Zamówienia działowe',
  laser: 'Lasery',
  pallet: 'Palety',
  print_job: 'Zadania druku',
  project: 'Projekty',
  shortage: 'Braki',
  ticket: 'Zgłoszenia',
  warehouse_item: 'Pozycje magazynowe',
  warehouse_order: 'Zamówienia magazynowe',
  warehouse_package: 'Paczki magazynowe',
}

export function useAdminStatuses() {
  const toast = useAppToast()
  const statuses = ref<StatusResponse[]>([])
  const departmentsById = ref(new Map<number, string>())
  const isLoading = ref(true)
  const savingStatusIds = ref(new Set<number>())
  const search = ref('')
  const expandedScopeValues = ref<string[]>([])
  const draftColors = ref<Record<number, string>>({})

  const filteredStatuses = computed(() => {
    const searchValue = search.value.trim().toLocaleLowerCase('pl')
    if (!searchValue) return statuses.value

    return statuses.value.filter((status) => {
      const departmentName = status.departmentId
        ? departmentsById.value.get(status.departmentId) ?? `Dział #${status.departmentId}`
        : 'globalny'
      const searchableValue = [status.label, status.code, status.scope, departmentName]
        .join(' ')
        .toLocaleLowerCase('pl')

      return searchableValue.includes(searchValue)
    })
  })

  const groupedStatuses = computed<ScopeStatusGroup[]>(() => {
    const scopes = new Map<string, Map<number | null, StatusResponse[]>>()

    filteredStatuses.value.forEach((status) => {
      const departments = scopes.get(status.scope) ?? new Map<number | null, StatusResponse[]>()
      const departmentStatuses = departments.get(status.departmentId) ?? []

      departmentStatuses.push(status)
      departments.set(status.departmentId, departmentStatuses)
      scopes.set(status.scope, departments)
    })

    return [...scopes.entries()]
      .map(([scope, departments]) => ({
        scope,
        label: scopeLabels[scope] ?? scope,
        departments: [...departments.entries()]
          .map(([departmentId, departmentStatuses]) => ({
            departmentId,
            departmentName: departmentId
              ? departmentsById.value.get(departmentId) ?? `Dział #${departmentId}`
              : 'Globalne',
            statuses: [...departmentStatuses].sort(
              (first, second) => first.sortOrder - second.sortOrder || first.id - second.id,
            ),
          }))
          .sort((first, second) => first.departmentName.localeCompare(second.departmentName, 'pl')),
      }))
      .sort((first, second) => first.label.localeCompare(second.label, 'pl'))
  })

  const departmentStatusesCount = computed(
    () => statuses.value.filter((status) => status.departmentId !== null).length,
  )

  function statusStyle(status: StatusResponse): Record<string, string> {
    if (!status.color) return {}

    return {
      '--status-color': status.color,
      '--status-color-muted': `${status.color}1f`,
    }
  }

  function isSavingStatus(statusId: number): boolean {
    return savingStatusIds.value.has(statusId)
  }

  function getStatusColor(status: StatusResponse): string {
    return draftColors.value[status.id] ?? status.color?.replace('#', '') ?? '64748b'
  }

  function setDraftColor(statusId: number, color: string): void {
    draftColors.value = {
      ...draftColors.value,
      [statusId]: color,
    }
  }

  async function loadStatuses(): Promise<void> {
    isLoading.value = true

    try {
      const [statusList, departmentSettings] = await Promise.all([
        statusesApiClient.getStatuses(),
        departmentsApiClient.getSettings(),
      ])

      statuses.value = statusList
      departmentsById.value = new Map(
        departmentSettings.departments.map(
          (department): [number, string] => [department.id, department.name],
        ),
      )
    } catch {
      toast.error('Nie udało się pobrać statusów.')
    } finally {
      isLoading.value = false
    }
  }

  async function saveStatusColor(status: StatusResponse): Promise<void> {
    const color = getStatusColor(status)
    const normalizedColor = `#${color.replace('#', '')}`

    if (normalizedColor === status.color) return

    const nextSavingStatusIds = new Set(savingStatusIds.value)
    nextSavingStatusIds.add(status.id)
    savingStatusIds.value = nextSavingStatusIds

    try {
      const updatedStatus = await statusesApiClient.updateStatusColor(status.id, { color: normalizedColor })
      const statusIndex = statuses.value.findIndex((item) => item.id === updatedStatus.id)

      if (statusIndex >= 0) statuses.value.splice(statusIndex, 1, updatedStatus)
      const remainingDraftColors = { ...draftColors.value }
      delete remainingDraftColors[status.id]
      draftColors.value = remainingDraftColors
      toast.success('Kolor statusu został zapisany.')
    } catch {
      toast.error('Nie udało się zapisać koloru statusu.')
      const remainingDraftColors = { ...draftColors.value }
      delete remainingDraftColors[status.id]
      draftColors.value = remainingDraftColors
    } finally {
      const nextSavingStatusIds = new Set(savingStatusIds.value)
      nextSavingStatusIds.delete(status.id)
      savingStatusIds.value = nextSavingStatusIds
    }
  }

  onMounted(() => {
    void loadStatuses()
  })

  return {
    departmentStatusesCount,
    expandedScopeValues,
    getStatusColor,
    groupedStatuses,
    isLoading,
    isSavingStatus,
    loadStatuses,
    saveStatusColor,
    search,
    setDraftColor,
    statuses,
    statusStyle,
  }
}
