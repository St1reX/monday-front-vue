import { computed, ref, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'

import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type { Order, Pallet } from '@/types/orders/responses/orders.response.types'

export function useOrderPalletsData() {
  const route = useRoute()
  const loader = useLoadSpinner()
  const order = ref<Order | null>(null)
  const pallets = ref<Pallet[]>([])
  const isLoadingPage = ref(false)
  const orderId = computed(() => Number(route.params.id))
  const isPageLoadingVisible = computed(() => isLoadingPage.value)
  const summary = computed(() => ({
    count: pallets.value.length,
    ready: pallets.value.filter((pallet) => pallet.ready).length,
    quantity: pallets.value.reduce((sum, pallet) => sum + pallet.summary.quantity, 0),
    weight: pallets.value.reduce((sum, pallet) => sum + pallet.summary.totalWeightKg, 0),
  }))

  watch(orderId, () => void loadPageData(), { immediate: true })

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return
    isLoadingPage.value = true
    try {
      const [loadedOrder, loadedPallets] = await loader.run(() =>
        Promise.all([
          ordersApiClient.getOrder(orderId.value),
          ordersApiClient.getPallets(orderId.value),
        ]),
      )
      order.value = loadedOrder
      pallets.value = sortPallets(loadedPallets, loadedOrder.departmentId)
    } finally {
      isLoadingPage.value = false
    }
  }

  function upsertPallet(pallet: Pallet): void {
    const exists = pallets.value.some((candidate) => candidate.id === pallet.id)
    const updatedPallets = exists
      ? pallets.value.map((candidate) => (candidate.id === pallet.id ? pallet : candidate))
      : [...pallets.value, pallet]
    pallets.value = sortPallets(updatedPallets, order.value?.departmentId)
  }

  function sortPallets(rows: Pallet[], departmentId: number | undefined): Pallet[] {
    return [...rows].sort((first, second) => {
      const firstIsOwned = first.ownerDepartmentId === departmentId
      const secondIsOwned = second.ownerDepartmentId === departmentId

      if (firstIsOwned === secondIsOwned) return 0

      return firstIsOwned ? -1 : 1
    })
  }

  function nextPalletName(): string {
    const departmentShortcut = order.value?.department.shortcut ?? 'PAL'
    const palletNumber =
      pallets.value.length < 10 ? `0${pallets.value.length + 1}` : `${pallets.value.length + 1}`
    return `${departmentShortcut}-${palletNumber}`
  }

  function keepPalletLists(savedPallet: Pallet, currentPallet: Ref<Pallet | null>): Pallet {
    const current = currentPallet.value
    if (!current || savedPallet.id !== current.id) return savedPallet
    return {
      ...savedPallet,
      items: savedPallet.items.length ? savedPallet.items : current.items,
      availableItems: savedPallet.availableItems.length
        ? savedPallet.availableItems
        : current.availableItems,
    }
  }

  return {
    isPageLoadingVisible,
    keepPalletLists,
    loadPageData,
    nextPalletName,
    order,
    orderId,
    pallets,
    summary,
    upsertPallet,
  }
}
