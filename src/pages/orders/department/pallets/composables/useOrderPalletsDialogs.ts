import { computed, reactive, ref, watch, type Ref } from 'vue'

import { ApiError } from '@/api/errors'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import type { PalletReadyErrorDetails } from '@/types/orders/responses/orders.response.types'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { palletTypes, type PalletType } from '@/constants/pallets/pallets.const'
import type { Order, Pallet, PalletItem, PalletOwner } from '@/types/orders/responses/orders.response.types'

export type PalletForm = {
  id: number | null
  ownerUserId: number | null
  type: PalletType
  extraWeight: number | null
  manualWeightKg: number | null
}

type UseOrderPalletsDialogsOptions = {
  order: Ref<Order | null>
  pallets: Ref<Pallet[]>
  workspacePallet: Ref<Pallet | null>
  canWritePallets: Ref<boolean>
  canManagePallets: Ref<boolean>
  isOrderLocked: Ref<boolean>
  isWorkspaceReadonly: Ref<boolean>
  keepPalletLists: (pallet: Pallet, currentPallet: Ref<Pallet | null>) => Pallet
  upsertPallet: (pallet: Pallet) => void
}

export function useOrderPalletsDialogs(options: UseOrderPalletsDialogsOptions) {
  const {
    order,
    pallets,
    workspacePallet,
    canWritePallets,
    canManagePallets,
    isOrderLocked,
    isWorkspaceReadonly,
    keepPalletLists,
    upsertPallet,
  } = options
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const dialogVisible = ref(false)
  const workspaceDialogVisible = ref(false)
  const workspaceError = ref<string | null>(null)
  const importablePallets = ref<Pallet[]>([])
  const palletOwners = ref<PalletOwner[]>([])
  const importPalletId = ref<number | null>(null)
  const isLoadingImportablePallets = ref(false)
  const isLoadingPalletOwners = ref(false)
  const palletReadyDialogVisible = ref(false)
  const palletReadyConfirmed = ref(false)
  const palletReadyErrors = ref<string[]>([])
  const palletReadyCandidate = ref<Pallet | null>(null)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)
  const form = reactive<PalletForm>({
    id: null,
    ownerUserId: null,
    type: palletTypes.crate,
    extraWeight: null,
    manualWeightKg: null,
  })
  const typeOptions = [
    { label: 'Europaleta', value: palletTypes.euroPallet },
    { label: 'Skrzynia', value: palletTypes.crate },
  ]
  const importablePalletOptions = computed(() =>
    importablePallets.value.map((pallet) => ({
      label: `${pallet.name} - ${pallet.summary.quantity} szt. - ${pallet.status.label}`,
      value: pallet.id,
    })),
  )
  const palletOwnerOptions = computed(() =>
    palletOwners.value.map((owner) => ({ label: owner.username, value: owner.id })),
  )

  watch(order, () => {
    importablePallets.value = []
    palletOwners.value = []
    importPalletId.value = null
  })

  function openAddDialog(): void {
    if (!canWritePallets.value || isOrderLocked.value) return
    formError.value = null
    Object.assign(form, {
      id: null,
      ownerUserId: null,
      type: palletTypes.crate,
      extraWeight: null,
      manualWeightKg: null,
    })
    dialogVisible.value = true
    void loadPalletOwners()
  }

  function openEditDialog(pallet: Pallet): void {
    workspaceError.value = null
    workspacePallet.value = pallet
    workspaceDialogVisible.value = true
  }

  async function savePallet(): Promise<void> {
    if (!canWritePallets.value || isOrderLocked.value) return
    if (!order.value) {
      return
    }
    if (!form.id && !form.ownerUserId) {
      formError.value = 'Wybierz właściciela palety.'
      return
    }
    isSaving.value = true
    formError.value = null
    try {
      const payload = {
        type: form.type,
        extraWeight: form.extraWeight,
        manualWeightKg: form.manualWeightKg,
      }
      const savedPallet = form.id
        ? await ordersApiClient.patchPallet(order.value.id, form.id, payload)
        : await ordersApiClient.addPallet(order.value.id, {
            ...payload,
            ownerUserId: form.ownerUserId!,
          })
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
    if (!order.value || !canWritePallets.value || isOrderLocked.value) return
    palletReadyCandidate.value = pallet
    palletReadyConfirmed.value = false
    palletReadyErrors.value = []
    palletReadyDialogVisible.value = true
  }

  async function markPalletReady(): Promise<void> {
    if (
      !order.value ||
      !canWritePallets.value ||
      isOrderLocked.value ||
      !palletReadyCandidate.value ||
      !palletReadyConfirmed.value
    )
      return
    const pallet = palletReadyCandidate.value
    isSaving.value = true
    palletReadyErrors.value = []
    try {
      upsertPallet(await ordersApiClient.markPalletReady(order.value.id, pallet.id))
      palletReadyDialogVisible.value = false
      palletReadyCandidate.value = null
      palletReadyConfirmed.value = false
      toast.success('Paleta oczekuje na odbiór kierowcy', pallet.name)
    } catch (error) {
      palletReadyErrors.value = toDialogErrors(
        error,
        'Sprawdź, czy wszystkie pozycje mają status końcowy.',
      )
      palletReadyConfirmed.value = false
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeletePallet(pallet: Pallet): void {
    if (!order.value || !canManagePallets.value || isOrderLocked.value) return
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
    input: Pick<PalletForm, 'type' | 'extraWeight' | 'manualWeightKg'>,
  ): Promise<void> {
    if (!order.value || isWorkspaceReadonly.value) {
      return
    }
    isSaving.value = true
    workspaceError.value = null
    try {
      const savedPallet = await ordersApiClient.patchPallet(order.value.id, pallet.id, {
        type: input.type,
        extraWeight: input.extraWeight,
        manualWeightKg: input.manualWeightKg,
      })
      const palletWithCurrentLists = keepPalletLists(savedPallet, workspacePallet)
      upsertPallet(palletWithCurrentLists)
      workspacePallet.value = palletWithCurrentLists
      toast.success('Parametry palety zapisane', palletWithCurrentLists.name)
    } catch (error) {
      workspaceError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zapisać palety.'
    } finally {
      isSaving.value = false
    }
  }

  async function saveWorkspacePalletItems(
    pallet: Pallet,
    selectedItems: PalletItem[],
  ): Promise<void> {
    if (!order.value || isWorkspaceReadonly.value) return
    isSaving.value = true
    workspaceError.value = null
    try {
      const updatedPallet = await ordersApiClient.setPalletItems(
        order.value.id,
        pallet.id,
        selectedItems.map((item) => item.id),
      )
      const refreshedPallets = await ordersApiClient.getPallets(order.value.id)
      pallets.value = refreshedPallets
      workspacePallet.value =
        refreshedPallets.find((candidate) => candidate.id === updatedPallet.id) ?? updatedPallet
      toast.success('Zawartość palety zapisana', pallet.name)
    } catch (error) {
      workspaceError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zapisać zawartości palety.'
    } finally {
      isSaving.value = false
    }
  }

  async function loadImportablePallets(): Promise<void> {
    if (
      !order.value ||
      !canWritePallets.value ||
      isOrderLocked.value ||
      isLoadingImportablePallets.value
    )
      return
    isLoadingImportablePallets.value = true
    formError.value = null
    try {
      importablePallets.value = await ordersApiClient.getImportablePallets(order.value.id)
      importPalletId.value = importablePallets.value[0]?.id ?? null
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.message : 'Nie udało się pobrać palet do importu.'
    } finally {
      isLoadingImportablePallets.value = false
    }
  }

  async function loadPalletOwners(): Promise<void> {
    if (!order.value || isLoadingPalletOwners.value) return

    isLoadingPalletOwners.value = true
    formError.value = null
    try {
      palletOwners.value = await ordersApiClient.getPalletOwners(order.value.id)
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.message : 'Nie udało się pobrać właścicieli palet.'
    } finally {
      isLoadingPalletOwners.value = false
    }
  }

  async function importPallet(): Promise<void> {
    if (
      !order.value ||
      !canWritePallets.value ||
      isOrderLocked.value ||
      !importPalletId.value
    )
      return
    isSaving.value = true
    formError.value = null
    try {
      const importedPallet = await ordersApiClient.importPallet(
        order.value.id,
        importPalletId.value,
      )
      upsertPallet(importedPallet)
      importablePallets.value = importablePallets.value.filter(
        (pallet) => pallet.id !== importedPallet.id,
      )
      importPalletId.value = importablePallets.value[0]?.id ?? null
      dialogVisible.value = false
      toast.success('Paleta zaimportowana', importedPallet.name)
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zaimportować palety.'
    } finally {
      isSaving.value = false
    }
  }

  function toDialogErrors(error: unknown, fallbackMessage: string): string[] {
    if (error instanceof ApiError && isPalletReadyErrorDetails(error.details?.details)) {
      const details = error.details.details
      const errors: string[] = []
      if (!details.hasItems) errors.push('Paleta jest pusta.')
      if (details.notReadyItems > 0)
        errors.push(
          `${details.notReadyItems} ${details.notReadyItems === 1 ? 'pozycja nie ma statusu końcowego' : 'pozycji nie ma statusu końcowego'}.`,
        )
      return errors
    }
    return (error instanceof ApiError ? error.message : fallbackMessage)
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  }

  function isPalletReadyErrorDetails(value: unknown): value is PalletReadyErrorDetails {
    return (
      typeof value === 'object' &&
      value !== null &&
      'type' in value &&
      value.type === 'PALLET_READY_VALIDATION'
    )
  }

  return {
    confirmDeletePallet,
    confirmPalletReady,
    dialogVisible,
    form,
    formError,
    importablePalletOptions,
    importPallet,
    importPalletId,
    isLoadingImportablePallets,
    isLoadingPalletOwners,
    isSaving,
    loadImportablePallets,
    loadPalletOwners,
    markPalletReady,
    openAddDialog,
    openEditDialog,
    palletReadyCandidate,
    palletReadyConfirmed,
    palletReadyDialogVisible,
    palletReadyErrors,
    palletOwnerOptions,
    savePallet,
    saveWorkspacePalletItems,
    saveWorkspacePalletParams,
    typeOptions,
    workspaceDialogVisible,
    workspaceError,
    workspacePallet,
  }
}
