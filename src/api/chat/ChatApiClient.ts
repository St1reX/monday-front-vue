import { ApiClient } from '@/api/ApiClient'
import type {
  ChatOrderMessage,
  ChatOrderMessageCounts,
  ChatActionResult,
} from '@/types/chat/responses/chat.response.types'
import type {
  CreateOrderChatMessageInput,
} from '@/types/chat/requests/chat.request.types'

export class ChatApiClient extends ApiClient {
  getOrderMessageCounts(): Promise<ChatOrderMessageCounts> {
    return this.get<ChatOrderMessageCounts>('/chat/orders/message-counts')
  }

  getOrderMessages(orderId: string, limit = 100): Promise<ChatOrderMessage[]> {
    return this.get<ChatOrderMessage[]>(`/chat/orders/${encodeURIComponent(orderId)}/messages`, {
      params: { limit },
    })
  }

  createOrderMessage(
    orderId: string,
    input: CreateOrderChatMessageInput,
  ): Promise<ChatOrderMessage> {
    return this.post<ChatOrderMessage, CreateOrderChatMessageInput>(
      `/chat/orders/${encodeURIComponent(orderId)}/messages`,
      input,
    )
  }

  markOrderAsRead(orderId: string): Promise<ChatActionResult> {
    return this.post<ChatActionResult>(`/chat/orders/${encodeURIComponent(orderId)}/read`)
  }

  notifyOrderTyping(orderId: string): Promise<void> {
    return this.post<void>(`/chat/orders/${encodeURIComponent(orderId)}/typing`)
  }

  deleteOrderMessage(orderId: string, messageId: number): Promise<ChatOrderMessage> {
    return this.delete<ChatOrderMessage>(
      `/chat/orders/${encodeURIComponent(orderId)}/messages/${messageId}`,
    )
  }
}

export const chatApiClient = new ChatApiClient()
