import { computed, reactive, ref, type Ref } from 'vue'

import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { ApiError } from '@/api/errors'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { ChatUnreadCounts } from '@/types/chat/responses/chat.response.types'
import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import moment, { formatLocalizedDate } from '@/utils/date/formatDate'
import { getOrderName } from '../../utils/orderUtils'

type OrderForm = {
  id: number | null
  dateTo: Date | null
  notes: string
}

type UseOrdersMenuDialogsOptions = {
  orders: Ref<Order[]>
  itemsByOrder: Ref<Record<number, OrderItem[]>>
  unreadCounts: Ref<ChatUnreadCounts>
  upsertOrder: (order: Order) => Promise<void>
}

export function useOrdersMenuDialogs({
  orders,
  itemsByOrder,
  unreadCounts,
  upsertOrder,
}: UseOrdersMenuDialogsOptions) {
  const toast = useAppToast()
  const appConfirm = useAppConfirm()

  const formDialogVisible = ref(false)
  const duplicateDialogVisible = ref(false)
  const formError = ref<string | null>(null)
  const isSavingOrder = ref(false)
  const chatOrder = ref<Order | null>(null)
  const chatVisible = ref(false)

  const form = reactive<OrderForm>({
    id: null,
    dateTo: null,
    notes: '',
  })

  const chatTitle = computed(
    () => chatOrder.value?.name || `Zamówienie #${chatOrder.value?.id ?? ''}`,
  )

  function openEditDialog(order: Order): void {
    formError.value = null
    Object.assign(form, {
      id: order.id,
      dateTo: order.dateTo ? moment(order.dateTo).toDate() : null,
      notes: order.notes ?? '',
    })
    formDialogVisible.value = true
  }

  async function saveOrder(): Promise<void> {
    formError.value = null

    if (!form.id) {
      formError.value = 'Nie wybrano zamówienia.'
      return
    }

    isSavingOrder.value = true

    try {
      const savedOrder = await ordersApiClient.patchOrderFromMenu(form.id, {
        dateTo: form.dateTo ? formatLocalizedDate(form.dateTo, 'YYYY-MM-DD') : null,
        notes: form.notes.trim() || null,
      })

      await upsertOrder(savedOrder)
      formDialogVisible.value = false
      toast.success('Zamówienie zapisane', 'Zmieniono termin lub uwagi.')
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zapisać zamówienia.'
    } finally {
      isSavingOrder.value = false
    }
  }

  function confirmDeleteOrder(order: Order): void {
    appConfirm.require({
      header: 'Usunąć zamówienie?',
      message: `Czy na pewno chcesz trwale usunąć „${getOrderName(order)}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await deleteOrder(order)
      },
    })
  }

  async function deleteOrder(order: Order): Promise<void> {
    await ordersApiClient.deleteOrderPermanently(order.id)
    orders.value = orders.value.filter((item) => item.id !== order.id)
    const { [order.id]: _removed, ...restItems } = itemsByOrder.value
    itemsByOrder.value = restItems
    toast.success('Zamówienie usunięte', 'Usunięto zamówienie z systemu.')
  }

  function openChat(order: Order): void {
    chatOrder.value = order
    chatVisible.value = true
  }

  function clearUnread(orderId: string): void {
    const { [orderId]: _removed, ...rest } = unreadCounts.value
    unreadCounts.value = rest
  }

  return {
    chatOrder,
    chatTitle,
    chatVisible,
    clearUnread,
    confirmDeleteOrder,
    duplicateDialogVisible,
    form,
    formDialogVisible,
    formError,
    isSavingOrder,
    openChat,
    openEditDialog,
    saveOrder,
  }
}
