import { computed, onMounted, reactive, ref, watch } from 'vue'

import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  DepartmentSettings,
  DepartmentSettingsOptions,
} from '@/types/departments/responses/departments.response.types'

export function useAdminDepartments() {
  const toast = useAppToast()
  const isLoading = ref(true)
  const isSaving = ref(false)
  const selectedDepartmentId = ref<number | null>(null)
  const settings = ref<DepartmentSettingsOptions>({
    departments: [],
    supervisors: [],
    printClients: [],
  })
  const form = reactive({
    supervisorUserId: null as number | null,
    defaultPrintClientId: null as number | null,
    overrideShortageQuantityWithMoq: false,
    autoCreatePrintJobForShortage: false,
  })

  const selectedDepartment = computed<DepartmentSettings | null>(
    () =>
      settings.value.departments.find(
        (department) => department.id === selectedDepartmentId.value,
      ) ?? null,
  )
  const activeDepartmentsCount = computed(
    () => settings.value.departments.filter((department) => department.active).length,
  )
  const unconfiguredDepartmentsCount = computed(
    () =>
      settings.value.departments.filter(
        (department) => !department.supervisorUserId || !department.defaultPrintClientId,
      ).length,
  )
  const canSave = computed(
    () =>
      selectedDepartment.value !== null &&
      form.supervisorUserId !== null &&
      form.defaultPrintClientId !== null,
  )

  watch(
    selectedDepartment,
    (department) => {
      if (!department) return

      form.supervisorUserId = department.supervisorUserId
      form.defaultPrintClientId = department.defaultPrintClientId
      form.overrideShortageQuantityWithMoq = department.overrideShortageQuantityWithMoq
      form.autoCreatePrintJobForShortage = department.autoCreatePrintJobForShortage
    },
    { immediate: true },
  )

  onMounted(() => {
    void loadSettings()
  })

  async function loadSettings(): Promise<void> {
    isLoading.value = true
    try {
      settings.value = await departmentsApiClient.getSettings()
      selectedDepartmentId.value = settings.value.departments[0]?.id ?? null
    } finally {
      isLoading.value = false
    }
  }

  async function saveSettings(): Promise<void> {
    if (!selectedDepartment.value || !canSave.value) {
      toast.warning('Wybierz opiekuna oraz domyślną drukarkę działu.')
      return
    }

    isSaving.value = true
    try {
      const department = await departmentsApiClient.updateSettings(selectedDepartment.value.id, {
        supervisorUserId: form.supervisorUserId,
        defaultPrintClientId: form.defaultPrintClientId,
        overrideShortageQuantityWithMoq: form.overrideShortageQuantityWithMoq,
        autoCreatePrintJobForShortage: form.autoCreatePrintJobForShortage,
      })
      const index = settings.value.departments.findIndex((item) => item.id === department.id)
      settings.value.departments.splice(index, 1, department)
      toast.success('Ustawienia działu zostały zapisane.')
    } finally {
      isSaving.value = false
    }
  }

  return {
    activeDepartmentsCount,
    canSave,
    form,
    isLoading,
    isSaving,
    loadSettings,
    saveSettings,
    selectedDepartment,
    selectedDepartmentId,
    settings,
    unconfiguredDepartmentsCount,
  }
}
