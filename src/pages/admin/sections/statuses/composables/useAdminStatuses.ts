import { computed, onMounted, ref } from 'vue'

import { statusesApiClient } from '@/api/statuses/StatusesApiClient'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { CreateEditableStatusInput, UpdateEditableStatusInput } from '@/types/statuses/requests/statuses.request.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export const editableScopes = new Set(['shortage', 'department_item'])

type EditableScope = 'shortage' | 'department_item'
type DepartmentStatusGroup = { departmentId: number | null; departmentName: string; statuses: StatusResponse[] }
type ScopeStatusGroup = { scope: string; label: string; departments: DepartmentStatusGroup[] }
type StatusDialogContext = { scope: EditableScope; departmentId: number | null; departmentName: string | null }

const scopeLabels: Record<string, string> = {
  department_item: 'Pozycje działowe', department_order: 'Zamówienia działowe', laser: 'Lasery',
  pallet: 'Palety', print_job: 'Zadania druku', project: 'Projekty', shortage: 'Braki',
  ticket: 'Zgłoszenia', warehouse_item: 'Pozycje magazynowe', warehouse_order: 'Zamówienia magazynowe', warehouse_package: 'Paczki magazynowe',
}

function isEditableScope(scope: string): scope is EditableScope {
  return editableScopes.has(scope)
}

export function useAdminStatuses() {
  const toast = useAppToast()
  const statuses = ref<StatusResponse[]>([])
  const departmentsById = ref(new Map<number, string>())
  const isLoading = ref(true)
  const isSaving = ref(false)
  const search = ref('')
  const expandedScopeValues = ref<string[]>([])
  const statusDialogVisible = ref(false)
  const editedStatus = ref<StatusResponse | null>(null)
  const statusDialogContext = ref<StatusDialogContext | null>(null)

  const filteredStatuses = computed(() => {
    const searchValue = search.value.trim().toLocaleLowerCase('pl')
    if (!searchValue) return statuses.value
    return statuses.value.filter((status) => {
      const departmentName = status.departmentId ? departmentsById.value.get(status.departmentId) ?? `Dział #${status.departmentId}` : 'globalny'
      return [status.label, status.code, status.scope, departmentName].join(' ').toLocaleLowerCase('pl').includes(searchValue)
    })
  })

  const groupedStatuses = computed<ScopeStatusGroup[]>(() => {
    const scopes = new Map<string, Map<number | null, StatusResponse[]>>()
    filteredStatuses.value.forEach((status) => {
      const departments = scopes.get(status.scope) ?? new Map<number | null, StatusResponse[]>()
      departments.set(status.departmentId, [...(departments.get(status.departmentId) ?? []), status])
      scopes.set(status.scope, departments)
    })

    if (!search.value.trim()) {
      const departmentItemStatuses = scopes.get('department_item') ?? new Map<number | null, StatusResponse[]>()
      departmentsById.value.forEach((_name, id) => {
        if (!departmentItemStatuses.has(id)) departmentItemStatuses.set(id, [])
      })
      if (departmentItemStatuses.size > 0) scopes.set('department_item', departmentItemStatuses)
    }

    return [...scopes.entries()].map(([scope, departments]) => ({
      scope,
      label: scopeLabels[scope] ?? scope,
      departments: [...departments.entries()].map(([departmentId, departmentStatuses]) => ({
        departmentId,
        departmentName: departmentId ? departmentsById.value.get(departmentId) ?? `Dział #${departmentId}` : 'Globalne',
        statuses: [...departmentStatuses].sort((first, second) => first.sortOrder - second.sortOrder || first.id - second.id),
      })).sort((first, second) => {
        if (first.departmentId === null) return second.departmentId === null ? 0 : -1
        if (second.departmentId === null) return 1
        return first.departmentName.localeCompare(second.departmentName, 'pl')
      }),
    })).sort((first, second) => first.label.localeCompare(second.label, 'pl'))
  })

  const departmentStatusesCount = computed(() => statuses.value.filter((status) => status.departmentId !== null).length)
  const activeStatusesCount = computed(() => statuses.value.filter((status) => status.active).length)
  const statusDialogScope = computed(() => statusDialogContext.value?.scope ?? null)
  const statusDialogDepartmentId = computed(() => statusDialogContext.value?.departmentId ?? null)
  const statusDialogDepartmentName = computed(() => statusDialogContext.value?.departmentName ?? null)

  function statusStyle(status: StatusResponse): Record<string, string> {
    return status.color ? { '--status-color': status.color, '--status-color-muted': `${status.color}1f` } : {}
  }

  function canEditStatus(status: StatusResponse): boolean {
    return isEditableScope(status.scope)
      && (status.scope === 'shortage' || status.departmentId !== null)
  }

  function canAddStatus(scope: string, departmentId: number | null): boolean {
    return isEditableScope(scope) && (scope === 'shortage' || departmentId !== null)
  }

  function openCreateDialog(scope: string, departmentId: number | null, departmentName: string): void {
    if (!isEditableScope(scope) || !canAddStatus(scope, departmentId)) return
    editedStatus.value = null
    statusDialogContext.value = { scope, departmentId, departmentName }
    statusDialogVisible.value = true
  }

  function openEditDialog(status: StatusResponse): void {
    if (!canEditStatus(status) || !isEditableScope(status.scope)) return
    editedStatus.value = status
    statusDialogContext.value = {
      scope: status.scope,
      departmentId: status.departmentId,
      departmentName: status.departmentId ? departmentsById.value.get(status.departmentId) ?? `Dział #${status.departmentId}` : 'Globalne',
    }
    statusDialogVisible.value = true
  }

  async function loadStatuses(): Promise<void> {
    isLoading.value = true
    try {
      const [statusList, departmentSettings] = await Promise.all([statusesApiClient.getStatuses(), departmentsApiClient.getSettings()])
      statuses.value = statusList
      departmentsById.value = new Map(departmentSettings.departments.map((department): [number, string] => [department.id, department.name]))
    } catch {
      toast.error('Nie udało się pobrać statusów.')
    } finally {
      isLoading.value = false
    }
  }

  async function saveStatus(input: CreateEditableStatusInput | UpdateEditableStatusInput): Promise<void> {
    isSaving.value = true
    try {
      const status = editedStatus.value
        ? await statusesApiClient.updateStatus(editedStatus.value.id, input as UpdateEditableStatusInput)
        : await statusesApiClient.createStatus(input as CreateEditableStatusInput)
      const index = statuses.value.findIndex((item) => item.id === status.id)
      if (index >= 0) statuses.value.splice(index, 1, status)
      else statuses.value.push(status)
      statusDialogVisible.value = false
      toast.success(editedStatus.value ? 'Status został zapisany.' : 'Status został dodany.')
    } catch {
      toast.error('Nie udało się zapisać statusu. Sprawdź, czy nie koliduje z aktywną rolą biznesową.')
    } finally {
      isSaving.value = false
    }
  }

  async function deleteStatus(): Promise<void> {
    if (!editedStatus.value || !window.confirm(`Usunąć status „${editedStatus.value.label}”?`)) return
    isSaving.value = true
    try {
      await statusesApiClient.deleteStatus(editedStatus.value.id)
      statuses.value = statuses.value.filter((status) => status.id !== editedStatus.value?.id)
      statusDialogVisible.value = false
      toast.success('Status został usunięty.')
    } catch {
      toast.error('Nie można usunąć statusu używanego w historii.')
    } finally {
      isSaving.value = false
    }
  }

  onMounted(() => { void loadStatuses() })

  return {
    activeStatusesCount, canAddStatus, canEditStatus, deleteStatus, departmentStatusesCount, editedStatus, expandedScopeValues,
    groupedStatuses, isLoading, isSaving, loadStatuses, openCreateDialog, openEditDialog, saveStatus, search,
    statusDialogDepartmentId, statusDialogDepartmentName, statusDialogScope, statusDialogVisible, statuses, statusStyle,
  }
}
