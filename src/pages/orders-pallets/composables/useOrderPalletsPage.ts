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
import { palletTypes, type PalletType } from '@/constants/pallets/pallets.const'
import { useAuthStore } from '@/stores/auth.store'
import type { Order, Pallet } from '@/types/orders/types/orders.response.types'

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
  const summary = computed(() => ({
    count: pallets.value.length,
    ready: pallets.value.filter((pallet) => pallet.ready).length,
    quantity: pallets.value.reduce((sum, pallet) => sum + pallet.summary.quantity, 0),
    weight: pallets.value.reduce((sum, pallet) => sum + pallet.summary.totalWeightKg, 0),
  }))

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
    } finally {
      isLoadingPage.value = false
    }
  }

  function openAddDialog(): void {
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
    formError.value = null
    Object.assign(form, {
      id: pallet.id,
      name: pallet.name,
      type: pallet.type,
      extraWeight: pallet.extraWeight,
      manualWeightKg: pallet.manualWeightKg,
    })
    dialogVisible.value = true
  }

  async function savePallet(): Promise<void> {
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
    if (!order.value) return

    palletReadyCandidate.value = pallet
    palletReadyConfirmed.value = false
    palletReadyDialogVisible.value = true
  }

  async function markPalletReady(): Promise<void> {
    if (!order.value || !palletReadyCandidate.value || !palletReadyConfirmed.value) return

    const pallet = palletReadyCandidate.value
    upsertPallet(await ordersApiClient.markPalletReady(order.value.id, pallet.id))
    palletReadyDialogVisible.value = false
    palletReadyCandidate.value = null
    toast.success('Paleta zgłoszona', pallet.name)
  }

  function confirmDeletePallet(pallet: Pallet): void {
    if (!order.value) return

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
    isPageLoadingVisible,
    isSaving,
    loadPageData,
    markPalletReady,
    openAddDialog,
    openEditDialog,
    order,
    palletReadyCandidate,
    palletReadyConfirmed,
    palletReadyDialogVisible,
    pallets,
    savePallet,
    summary,
    typeOptions,
  }
}
