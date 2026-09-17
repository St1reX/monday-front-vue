import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import type { Order, OrderItem, Pallet } from '@/types/orders/responses/orders.response.types'
import type { Product, ProductAssignee } from '@/types/products/responses/products.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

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
  let productSearchTimeout: ReturnType<typeof window.setTimeout> | undefined
  let productSearchRequestId = 0

  const orderId = computed(() => Number(route.params.id))
  const isPageLoadingVisible = computed(() => isLoadingPage.value && !order.value)

  watch(
    orderId,
    () => {
      void loadPageData()
    },
    { immediate: true },
  )

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return

    const tableScroller = document.querySelector<HTMLElement>(
      '.order-items-table .p-datatable-wrapper',
    )
    const scrollPosition = tableScroller
      ? { left: tableScroller.scrollLeft, top: tableScroller.scrollTop }
      : null

    isLoadingPage.value = true

    try {
      const loadedOrder = await loader.run(() => ordersApiClient.getOrder(orderId.value))
      order.value = loadedOrder

      const [loadedItems, loadedPallets, loadedStatuses, loadedLasers, loadedUsers] =
        await Promise.all([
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
      if (scrollPosition) {
        await nextTick()
        requestAnimationFrame(() => {
          const refreshedScroller = document.querySelector<HTMLElement>(
            '.order-items-table .p-datatable-wrapper',
          )
          if (!refreshedScroller) return

          refreshedScroller.scrollLeft = scrollPosition.left
          refreshedScroller.scrollTop = scrollPosition.top
        })
      }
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

  async function refreshPallets(id: number): Promise<void> {
    pallets.value = await ordersApiClient.getPallets(id)
  }

  async function refreshOrder(id: number): Promise<void> {
    order.value = await ordersApiClient.getOrder(id)
  }

  function searchProducts(event: { query: string }): void {
    const query = event.query.trim()
    productSearchRequestId += 1

    if (productSearchTimeout) {
      window.clearTimeout(productSearchTimeout)
    }

    if (!order.value || query.length < 2) {
      productSuggestions.value = []
      return
    }

    const requestId = productSearchRequestId
    const departmentId = order.value.departmentId

    productSearchTimeout = window.setTimeout(() => {
      void productsApiClient
        .getProducts({
          departmentId,
          search: query,
        })
        .then((products) => {
          if (requestId === productSearchRequestId) {
            productSuggestions.value = products
          }
        })
    }, 500)
  }

  onBeforeUnmount(() => {
    if (productSearchTimeout) {
      window.clearTimeout(productSearchTimeout)
    }
  })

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
    orderId,
    pallets,
    productSuggestions,
    refreshItemsAndPallets,
    refreshOrder,
    refreshPallets,
    removeItem,
    searchProducts,
    statuses,
    upsertItem,
    users,
  }
}
