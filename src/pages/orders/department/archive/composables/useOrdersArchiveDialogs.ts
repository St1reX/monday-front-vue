import { ref } from 'vue'

import type { Order } from '@/types/orders/responses/orders.response.types'

export function useOrdersArchiveDialogs() {
  const detailsOrder = ref<Order | null>(null)
  const detailsVisible = ref(false)

  function openDetails(order: Order): void {
    detailsOrder.value = order
    detailsVisible.value = true
  }

  return {
    detailsOrder,
    detailsVisible,
    openDetails,
  }
}
