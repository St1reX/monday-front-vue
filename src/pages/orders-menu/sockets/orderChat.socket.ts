import { computed, type Ref } from 'vue'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import type { ChatOrderMessage, ChatUnreadCounts } from '@/types/chat/types/chat.response.types'
import type { AppUser } from '@/types/globals/types/appUser.types'
import type { Order } from '@/types/orders/types/orders.response.types'

export const orderChatSocketEvents = {
  message: 'chat_order_message_created',
  messageDeleted: 'chat_order_message_deleted',
} as const

type UseOrdersMenuChatBadgesSocketOptions = {
  chatOrder: Ref<Order | null>
  chatVisible: Ref<boolean>
  unreadCounts: Ref<ChatUnreadCounts>
  user: Ref<AppUser | null>
}

type UseOrderChatDialogSocketOptions = {
  orderId: Ref<string | null>
  messages: Ref<ChatOrderMessage[]>
  user: Ref<AppUser | null>
  markAsRead: (orderId: string) => Promise<void>
  scrollToBottom: () => Promise<void>
}

export function useOrdersMenuChatBadgesSocket({
  chatOrder,
  chatVisible,
  unreadCounts,
  user,
}: UseOrdersMenuChatBadgesSocketOptions): void {
  const activeChatOrderId = computed(() =>
    chatVisible.value && chatOrder.value ? String(chatOrder.value.id) : null,
  )

  useSocketEvent<ChatOrderMessage>(orderChatSocketEvents.message, (message) => {
    if (isCurrentUserMessage(message, user.value)) return
    if (String(message.orderId) === activeChatOrderId.value) return

    unreadCounts.value = {
      ...unreadCounts.value,
      [message.orderId]: (unreadCounts.value[message.orderId] || 0) + 1,
    }
  })
}

export function useOrderChatDialogSocket({
  orderId,
  messages,
  user,
  markAsRead,
  scrollToBottom,
}: UseOrderChatDialogSocketOptions): void {
  useSocketEvent<ChatOrderMessage>(orderChatSocketEvents.message, (message) => {
    if (String(message.orderId) !== orderId.value) return

    upsertMessage(messages, normalizeMessage(message, user.value))
    void markAsRead(orderId.value)
    void scrollToBottom()
  })

  useSocketEvent<ChatOrderMessage>(orderChatSocketEvents.messageDeleted, (message) => {
    if (String(message.orderId) !== orderId.value) return

    upsertMessage(messages, normalizeMessage(message, user.value))
  })
}

export async function markOrderChatAsRead(orderId: string): Promise<void> {
  await chatApiClient.markOrderAsRead(orderId)
}

export function normalizeMessage(
  message: ChatOrderMessage,
  user: AppUser | null,
): ChatOrderMessage {
  return {
    ...message,
    isMine: isCurrentUserMessage(message, user),
  }
}

export function upsertMessage(
  messages: Ref<ChatOrderMessage[]>,
  message: ChatOrderMessage,
): void {
  const messageIndex = messages.value.findIndex((item) => item.id === message.id)

  if (messageIndex >= 0) {
    messages.value = messages.value.map((item) => (item.id === message.id ? message : item))
    return
  }

  messages.value = [...messages.value, message].sort(
    (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt),
  )
}

function isCurrentUserMessage(message: ChatOrderMessage, user: AppUser | null): boolean {
  return Boolean(user && message.userId === user.id)
}
