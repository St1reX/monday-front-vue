import { ApiClient } from '@/api/ApiClient'
import type {
  ChatOrder,
  ChatOrderMessage,
  ChatUnreadCounts,
  ChatActionResult,
} from '@/types/chat/types/chat.response.types'
import type {
  ChatOrdersQuery,
  CreateOrderChatMessageInput,
} from '@/types/chat/types/chat.request.types'

export class ChatApiClient extends ApiClient {
  getOrderChats(query: ChatOrdersQuery): Promise<ChatOrder[]> {
    return this.get<ChatOrder[]>('/chat/orders', {
      params: query,
    })
  }

  getOrderUnreadCounts(): Promise<ChatUnreadCounts> {
    return this.get<ChatUnreadCounts>('/chat/orders/unread-counts')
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

  deleteOrderMessage(orderId: string, messageId: number): Promise<ChatOrderMessage> {
    return this.delete<ChatOrderMessage>(
      `/chat/orders/${encodeURIComponent(orderId)}/messages/${messageId}`,
    )
  }
}

export const chatApiClient = new ChatApiClient()

