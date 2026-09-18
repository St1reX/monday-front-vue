import { computed, onScopeDispose, type Ref } from 'vue'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import type { ChatOrderMessage, ChatOrderTypingUser, ChatUnreadCounts } from '@/types/chat/responses/chat.response.types'
import type { AppUser } from '@/types/globals/types/appUser.types'
import type { Order } from '@/types/orders/responses/orders.response.types'

export const orderChatSocketEvents = {
  message: 'chat_order_message_created',
  messageDeleted: 'chat_order_message_deleted',
  typingStarted: 'chat_order_typing_started',
} as const

type UseOrdersMenuChatBadgesSocketOptions = {
  chatOrder: Ref<Order | null>
  chatVisible: Ref<boolean>
  unreadCounts: Ref<ChatUnreadCounts>
  user: Ref<AppUser | null>
  refreshUnreadCounts: () => Promise<ChatUnreadCounts>
}

type UseOrderChatDialogSocketOptions = {
  orderId: Ref<string | null>
  visible: Ref<boolean>
  messages: Ref<ChatOrderMessage[]>
  user: Ref<AppUser | null>
  markAsRead: (orderId: string) => Promise<void>
  scrollToBottom: () => Promise<void>
  typingUsers: Ref<ChatOrderTypingUser[]>
}

export function useOrdersMenuChatBadgesSocket({
  chatOrder,
  chatVisible,
  unreadCounts,
  user,
  refreshUnreadCounts,
}: UseOrdersMenuChatBadgesSocketOptions): void {
  const activeChatOrderId = computed(() =>
    chatVisible.value && chatOrder.value ? String(chatOrder.value.id) : null,
  )

  useSocketEvent<ChatOrderMessage>(orderChatSocketEvents.message, (message) => {
    if (isCurrentUserMessage(message, user.value)) return
    if (String(message.orderId) === activeChatOrderId.value) return

    void refreshUnreadCounts().then((counts) => {
      unreadCounts.value = counts
    })
  })
}

export function useOrderChatDialogSocket({
  orderId,
  visible,
  messages,
  user,
  markAsRead,
  scrollToBottom,
  typingUsers,
}: UseOrderChatDialogSocketOptions): void {
  const typingTimers = new Map<number, ReturnType<typeof window.setTimeout>>()

  useSocketEvent<ChatOrderTypingUser>(orderChatSocketEvents.typingStarted, (typing) => {
    if (!visible.value || typing.orderId !== orderId.value || typing.userId === user.value?.id) return

    typingUsers.value = [...typingUsers.value.filter((item) => item.userId !== typing.userId), typing]
    const existingTimer = typingTimers.get(typing.userId)
    if (existingTimer) window.clearTimeout(existingTimer)
    typingTimers.set(typing.userId, window.setTimeout(() => removeTypingUser(typing.userId), 1_500))
  })

  useSocketEvent<ChatOrderMessage>(orderChatSocketEvents.message, (message) => {
    if (!visible.value || String(message.orderId) !== orderId.value) return

    removeTypingUser(message.userId)
    upsertMessage(messages, normalizeMessage(message, user.value))
    void markAsRead(orderId.value)
    void scrollToBottom()
  })

  useSocketEvent<ChatOrderMessage>(orderChatSocketEvents.messageDeleted, (message) => {
    if (!visible.value || String(message.orderId) !== orderId.value) return

    upsertMessage(messages, normalizeMessage(message, user.value))
  })

  function removeTypingUser(userId: number): void {
    const timer = typingTimers.get(userId)
    if (timer) window.clearTimeout(timer)
    typingTimers.delete(userId)
    typingUsers.value = typingUsers.value.filter((item) => item.userId !== userId)
  }

  onScopeDispose(() => typingTimers.forEach((timer) => window.clearTimeout(timer)))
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
