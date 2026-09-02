import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type { Laser } from '@/types/lasers/types/lasers.response.types'
import type { Order, OrderItem, Pallet } from '@/types/orders/types/orders.response.types'
import type { Product, ProductAssignee } from '@/types/products/types/products.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'

export function useOrderDetailsData() {
  const route = useRoute()
  const loader = useLoadSpinner()

  const order = ref<Order | null>(null)
  const items = ref<OrderItem[]>([])
  const pallets = ref<Pallet[]>([])
  const statuses = ref<StatusResponse[]>([])
  const lasers = ref<Laser[]>([])
  const users = ref<ProductAssignee[]>([])
  const productSuggestions = ref<Product[]>([])
  const isLoadingPage = ref(false)

  const orderId = computed(() => Number(route.params.id))
  const isPageLoadingVisible = computed(() => isLoadingPage.value || loader.isVisible.value)

  watch(orderId, () => {
    void loadPageData()
  }, { immediate: true })

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return

    try {
      isLoadingPage.value = true
      await loader.run(async () => {
        const loadedOrder = await ordersApiClient.getOrder(orderId.value)
        order.value = loadedOrder

        const [loadedItems, loadedPallets, loadedStatuses, loadedLasers, loadedUsers] = await Promise.all([
          ordersApiClient.getItems(loadedOrder.id),
          ordersApiClient.getPallets(loadedOrder.id),
          ordersApiClient.getItemStatuses(loadedOrder.departmentId),
          lasersApiClient.getLasers(),
          productsApiClient.getAssignees(),
        ])

        items.value = loadedItems
        pallets.value = loadedPallets
        statuses.value = loadedStatuses
        lasers.value = loadedLasers
        users.value = loadedUsers
      })
    } finally {
      isLoadingPage.value = false
    }
  }

  async function refreshItemsAndPallets(id: number): Promise<void> {
    const [loadedItems, loadedPallets] = await Promise.all([
      ordersApiClient.getItems(id),
      ordersApiClient.getPallets(id),
    ])

    items.value = loadedItems
    pallets.value = loadedPallets
  }

  async function searchProducts(event: { query: string }): Promise<void> {
    const query = event.query.trim()
    if (!order.value || query.length < 2) {
      productSuggestions.value = []
      return
    }

    productSuggestions.value = await productsApiClient.getProducts({
      departmentId: order.value.departmentId,
      search: query,
    })
  }

  function upsertItem(item: OrderItem): void {
    const index = items.value.findIndex((candidate) => candidate.id === item.id)
    if (index === -1) {
      items.value = [...items.value, item]
      return
    }

    items.value = items.value.map((candidate) => (candidate.id === item.id ? item : candidate))
  }

  function removeItem(itemId: number): void {
    items.value = items.value.filter((candidate) => candidate.id !== itemId)
  }

  return {
    isPageLoadingVisible,
    items,
    lasers,
    loadPageData,
    order,
    pallets,
    productSuggestions,
    refreshItemsAndPallets,
    removeItem,
    searchProducts,
    statuses,
    upsertItem,
    users,
  }
}
