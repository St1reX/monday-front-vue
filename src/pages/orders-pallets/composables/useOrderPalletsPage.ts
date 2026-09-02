import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { ApiError } from '@/api/errors'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels, hasRequiredAccessLevel } from '@/constants/accessLevels'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import { palletTypes, type PalletType } from '@/constants/pallets/pallets.const'
import { useAuthStore } from '@/stores/auth.store'
import type { Order, Pallet, PalletItem } from '@/types/orders/types/orders.response.types'

export type PalletForm = {
  id: number | null
  name: string
  type: PalletType | null
  extraWeight: number | null
  manualWeightKg: number | null
}

export function useOrderPalletsPage() {
  const route = useRoute()
  const loader = useLoadSpinner()
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const authStore = useAuthStore()

  const order = ref<Order | null>(null)
  const pallets = ref<Pallet[]>([])
  const dialogVisible = ref(false)
  const workspaceDialogVisible = ref(false)
  const workspacePallet = ref<Pallet | null>(null)
  const workspaceError = ref<string | null>(null)
  const importablePallets = ref<Pallet[]>([])
  const importPalletId = ref<number | null>(null)
  const isLoadingImportablePallets = ref(false)
  const palletReadyDialogVisible = ref(false)
  const palletReadyConfirmed = ref(false)
  const palletReadyCandidate = ref<Pallet | null>(null)
  const isSaving = ref(false)
  const isLoadingPage = ref(false)
  const formError = ref<string | null>(null)
  const form = reactive<PalletForm>({
    id: null,
    name: '',
    type: null,
    extraWeight: null,
    manualWeightKg: null,
  })

  const orderId = computed(() => Number(route.params.id))
  const isPageLoadingVisible = computed(() => isLoadingPage.value)
  const typeOptions = [
    { label: 'Bez typu', value: null },
    { label: 'Europaleta', value: palletTypes.euroPallet },
    { label: 'Skrzynia', value: palletTypes.crate },
  ]
  const canManagePallets = computed(() => {
    if (!authStore.user || !order.value) return false
    if (authStore.user.department === allDepartments) return true

    const hasOrderManageAccess = authStore.user.access.modules.some(
      (access) =>
        access.moduleSlug === modules.orders &&
        hasRequiredAccessLevel(access.accessLevel, accessLevels.manage) &&
        (!access.departmentSlug || access.departmentSlug === order.value?.department.slug),
    )
    const hasDepartmentManageAccess = authStore.user.access.departments.some(
      (access) =>
        access.departmentSlug === order.value?.department.slug &&
        hasRequiredAccessLevel(access.accessLevel, accessLevels.manage),
    )

    return hasOrderManageAccess && hasDepartmentManageAccess
  })
  const isOrderLocked = computed(() =>
    Boolean(order.value?.isArchived || order.value?.status?.code === orderStatusCodes.sentToWarehouse),
  )
  const isWorkspaceReadonly = computed(() =>
    Boolean(
      isOrderLocked.value ||
      workspacePallet.value?.locked ||
      workspacePallet.value?.ready,
    ),
  )
  const summary = computed(() => ({
    count: pallets.value.length,
    ready: pallets.value.filter((pallet) => pallet.ready).length,
    quantity: pallets.value.reduce((sum, pallet) => sum + pallet.summary.quantity, 0),
    weight: pallets.value.reduce((sum, pallet) => sum + pallet.summary.totalWeightKg, 0),
  }))
  const importablePalletOptions = computed(() =>
    importablePallets.value.map((pallet) => ({
      label: `${pallet.name} - ${pallet.summary.quantity} szt. - ${pallet.status.label}`,
      value: pallet.id,
    })),
  )

  watch(orderId, () => {
    void loadPageData()
  }, { immediate: true })

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return

    isLoadingPage.value = true

    try {
      const [loadedOrder, loadedPallets] = await loader.run(() => Promise.all([
        ordersApiClient.getOrder(orderId.value),
        ordersApiClient.getPallets(orderId.value),
      ]))

      order.value = loadedOrder
      pallets.value = loadedPallets
      importablePallets.value = []
      importPalletId.value = null
    } finally {
      isLoadingPage.value = false
    }
  }

  function openAddDialog(): void {
    if (isOrderLocked.value) return

    formError.value = null
    Object.assign(form, {
      id: null,
      name: nextPalletName(),
      type: null,
      extraWeight: null,
      manualWeightKg: null,
    })
    dialogVisible.value = true
  }

  function openEditDialog(pallet: Pallet): void {
    workspaceError.value = null
    workspacePallet.value = pallet
    workspaceDialogVisible.value = true
  }

  async function savePallet(): Promise<void> {
    if (isOrderLocked.value) return

    if (!order.value || !form.name.trim()) {
      formError.value = 'Podaj nazwę palety.'
      return
    }

    isSaving.value = true
    formError.value = null

    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        extraWeight: form.extraWeight,
        manualWeightKg: form.manualWeightKg,
      }
      const savedPallet = form.id
        ? await ordersApiClient.patchPallet(order.value.id, form.id, payload)
        : await ordersApiClient.addPallet(order.value.id, payload)

      upsertPallet(savedPallet)
      dialogVisible.value = false
      toast.success('Paleta zapisana', savedPallet.name)
    } catch (error) {
      formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać palety.'
    } finally {
      isSaving.value = false
    }
  }

  function confirmPalletReady(pallet: Pallet): void {
    if (!order.value || isOrderLocked.value) return

    palletReadyCandidate.value = pallet
    palletReadyConfirmed.value = false
    palletReadyDialogVisible.value = true
  }

  async function markPalletReady(): Promise<void> {
    if (!order.value || isOrderLocked.value || !palletReadyCandidate.value || !palletReadyConfirmed.value) return

    const pallet = palletReadyCandidate.value
    upsertPallet(await ordersApiClient.markPalletReady(order.value.id, pallet.id))
    palletReadyDialogVisible.value = false
    palletReadyCandidate.value = null
    toast.success('Paleta zgłoszona', pallet.name)
  }

  function confirmDeletePallet(pallet: Pallet): void {
    if (!order.value || isOrderLocked.value) return

    confirm.require({
      header: 'Usunąć paletę?',
      message: `Czy na pewno usunąć paletę ${pallet.name}?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!order.value) return

        await ordersApiClient.deletePallet(order.value.id, pallet.id)
        pallets.value = pallets.value.filter((candidate) => candidate.id !== pallet.id)
        toast.success('Paleta usunięta', pallet.name)
      },
    })
  }

  async function saveWorkspacePalletParams(
    pallet: Pallet,
    input: Omit<PalletForm, 'id'>,
  ): Promise<void> {
    if (!order.value || isWorkspaceReadonly.value || !input.name.trim()) {
      workspaceError.value = !input.name.trim() ? 'Podaj nazwę palety.' : null
      return
    }

    isSaving.value = true
    workspaceError.value = null

    try {
      const savedPallet = await ordersApiClient.patchPallet(order.value.id, pallet.id, {
        name: input.name.trim(),
        type: input.type,
        extraWeight: input.extraWeight,
        manualWeightKg: input.manualWeightKg,
      })

      upsertPallet(savedPallet)
      workspacePallet.value = savedPallet
      toast.success('Parametry palety zapisane', savedPallet.name)
    } catch (error) {
      workspaceError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać palety.'
    } finally {
      isSaving.value = false
    }
  }

  async function saveWorkspacePalletItems(pallet: Pallet, selectedItems: PalletItem[]): Promise<void> {
    if (!order.value || isWorkspaceReadonly.value) return

    const itemIds = selectedItems.map((item) => item.id)

    isSaving.value = true
    workspaceError.value = null

    try {
      const updatedPallet = await ordersApiClient.setPalletItems(order.value.id, pallet.id, itemIds)
      const refreshedPallets = await ordersApiClient.getPallets(order.value.id)
      pallets.value = refreshedPallets
      workspacePallet.value = refreshedPallets.find((candidate) => candidate.id === updatedPallet.id) ?? updatedPallet
      toast.success('Zawartość palety zapisana', pallet.name)
    } catch (error) {
      workspaceError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać zawartości palety.'
    } finally {
      isSaving.value = false
    }
  }

  async function loadImportablePallets(): Promise<void> {
    if (!order.value || isOrderLocked.value) return

    isLoadingImportablePallets.value = true
    workspaceError.value = null

    try {
      importablePallets.value = await ordersApiClient.getImportablePallets(order.value.id)
      importPalletId.value = importablePallets.value[0]?.id ?? null
    } catch (error) {
      workspaceError.value = error instanceof ApiError ? error.message : 'Nie udało się pobrać palet do importu.'
    } finally {
      isLoadingImportablePallets.value = false
    }
  }

  async function importPallet(): Promise<void> {
    if (!order.value || isOrderLocked.value || !importPalletId.value) return

    isSaving.value = true
    workspaceError.value = null

    try {
      const importedPallet = await ordersApiClient.importPallet(order.value.id, importPalletId.value)
      upsertPallet(importedPallet)
      importablePallets.value = importablePallets.value.filter((pallet) => pallet.id !== importedPallet.id)
      importPalletId.value = importablePallets.value[0]?.id ?? null
      toast.success('Paleta zaimportowana', importedPallet.name)
    } catch (error) {
      workspaceError.value = error instanceof ApiError ? error.message : 'Nie udało się zaimportować palety.'
    } finally {
      isSaving.value = false
    }
  }

  function upsertPallet(pallet: Pallet): void {
    const exists = pallets.value.some((candidate) => candidate.id === pallet.id)
    pallets.value = exists
      ? pallets.value.map((candidate) => (candidate.id === pallet.id ? pallet : candidate))
      : [...pallets.value, pallet]
  }

  function nextPalletName(): string {
    return `Paleta ${pallets.value.length + 1}`
  }

  return {
    canManagePallets,
    confirmDeletePallet,
    confirmPalletReady,
    dialogVisible,
    form,
    formError,
    importablePalletOptions,
    importPallet,
    importPalletId,
    isPageLoadingVisible,
    isOrderLocked,
    isLoadingImportablePallets,
    isSaving,
    isWorkspaceReadonly,
    loadPageData,
    loadImportablePallets,
    markPalletReady,
    openAddDialog,
    openEditDialog,
    order,
    palletReadyCandidate,
    palletReadyConfirmed,
    palletReadyDialogVisible,
    pallets,
    savePallet,
    saveWorkspacePalletItems,
    saveWorkspacePalletParams,
    summary,
    typeOptions,
    workspaceDialogVisible,
    workspaceError,
    workspacePallet,
  }
}
