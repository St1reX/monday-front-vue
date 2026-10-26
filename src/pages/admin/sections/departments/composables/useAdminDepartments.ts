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
  const isDepartmentSaving = ref(false)
  const isCreatingDepartment = ref(false)
  const selectedDepartmentId = ref<number | null>(null)
  const settings = ref<DepartmentSettingsOptions>({
    departments: [],
    notificationRecipients: [],
    printClients: [],
    cuttingPalletStatuses: [],
  })
  const form = reactive({
    notificationRecipientUserId: null as number | null,
    defaultPrintClientId: null as number | null,
    overrideShortageQuantityWithMoq: false,
    autoCreatePrintJobForShortage: false,
    cuttingPalletStatusId: null as number | null,
  })
  const departmentForm = reactive({
    slug: '',
    name: '',
    shortcut: '',
    color: '#64748b',
    active: true,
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
        (department) => !department.notificationRecipientUserId || !department.defaultPrintClientId,
      ).length,
  )
  const canSave = computed(
    () =>
      selectedDepartment.value !== null &&
      form.notificationRecipientUserId !== null &&
      form.defaultPrintClientId !== null,
  )
  const canSaveDepartment = computed(
    () => departmentForm.slug.trim().length > 0 && departmentForm.name.trim().length > 0,
  )

  watch(
    selectedDepartment,
    (department) => {
      if (!department || isCreatingDepartment.value) return

      form.notificationRecipientUserId = department.notificationRecipientUserId
      form.defaultPrintClientId = department.defaultPrintClientId
      form.overrideShortageQuantityWithMoq = department.overrideShortageQuantityWithMoq
      form.autoCreatePrintJobForShortage = department.autoCreatePrintJobForShortage
      form.cuttingPalletStatusId = department.cuttingPalletStatusId
      departmentForm.slug = department.slug
      departmentForm.name = department.name
      departmentForm.shortcut = department.shortcut ?? ''
      departmentForm.color = department.color ?? '#64748b'
      departmentForm.active = department.active
    },
    { immediate: true },
  )

  onMounted(() => {
    void loadSettings()
  })

  async function loadSettings(selectedId = selectedDepartmentId.value): Promise<void> {
    isLoading.value = true
    try {
      settings.value = await departmentsApiClient.getSettings()
      selectedDepartmentId.value = settings.value.departments.some(
        (department) => department.id === selectedId,
      )
        ? selectedId
        : settings.value.departments[0]?.id ?? null
    } finally {
      isLoading.value = false
    }
  }

  async function saveSettings(): Promise<void> {
    if (!selectedDepartment.value || !canSave.value) {
      toast.warning('Wybierz odbiorcę ogłoszeń systemowych oraz domyślną drukarkę działu.')
      return
    }

    isSaving.value = true
    try {
      const department = await departmentsApiClient.updateSettings(selectedDepartment.value.id, {
        notificationRecipientUserId: form.notificationRecipientUserId,
        defaultPrintClientId: form.defaultPrintClientId,
        overrideShortageQuantityWithMoq: form.overrideShortageQuantityWithMoq,
        autoCreatePrintJobForShortage: form.autoCreatePrintJobForShortage,
        cuttingPalletStatusId: form.cuttingPalletStatusId,
      })
      const index = settings.value.departments.findIndex((item) => item.id === department.id)
      settings.value.departments.splice(index, 1, department)
      toast.success('Ustawienia działu zostały zapisane.')
    } finally {
      isSaving.value = false
    }
  }

  function selectDepartment(id: number): void {
    isCreatingDepartment.value = false
    selectedDepartmentId.value = id
  }

  function startCreatingDepartment(): void {
    isCreatingDepartment.value = true
    selectedDepartmentId.value = null
    departmentForm.slug = ''
    departmentForm.name = ''
    departmentForm.shortcut = ''
    departmentForm.color = '#64748b'
    departmentForm.active = true
  }

  function cancelCreatingDepartment(): void {
    isCreatingDepartment.value = false
    selectedDepartmentId.value = settings.value.departments[0]?.id ?? null
  }

  async function saveDepartment(): Promise<void> {
    if (!canSaveDepartment.value) {
      toast.warning('Uzupełnij nazwę i slug działu.')
      return
    }

    isDepartmentSaving.value = true
    try {
      const isNewDepartment = isCreatingDepartment.value
      const input = {
        slug: departmentForm.slug.trim().toLowerCase(),
        name: departmentForm.name.trim(),
        shortcut: departmentForm.shortcut.trim() || null,
        color: departmentForm.color || null,
        active: departmentForm.active,
      }
      const department = isNewDepartment
        ? await departmentsApiClient.createDepartment(input)
        : selectedDepartment.value
          ? await departmentsApiClient.updateDepartment(selectedDepartment.value.id, input)
          : null

      if (!department) return

      isCreatingDepartment.value = false
      await loadSettings(department.id)
      toast.success(isNewDepartment ? 'Dział został utworzony.' : 'Dane działu zostały zapisane.')
    } finally {
      isDepartmentSaving.value = false
    }
  }

  return {
    activeDepartmentsCount,
    cancelCreatingDepartment,
    canSave,
    canSaveDepartment,
    departmentForm,
    form,
    isCreatingDepartment,
    isDepartmentSaving,
    isLoading,
    isSaving,
    loadSettings,
    saveSettings,
    saveDepartment,
    selectDepartment,
    startCreatingDepartment,
    selectedDepartment,
    selectedDepartmentId,
    settings,
    unconfiguredDepartmentsCount,
  }
}
