import { ApiClient } from '@/api/ApiClient'
import type {
  ChatGroup,
  ChatGroupMessage,
  ChatOrder,
  ChatOrderMessage,
  ChatUnreadCounts,
  ChatActionResult,
  ChatUser,
  PrivateChatMessage,
} from '@/types/chat/responses/chat.response.types'
import type {
  ChatHistoryQuery,
  ChatOrdersQuery,
  CreateChatGroupInput,
  CreateGroupMessageInput,
  CreateOrderChatMessageInput,
  CreatePrivateMessageInput,
  PatchChatGroupInput,
} from '@/types/chat/requests/chat.request.types'

export class ChatApiClient extends ApiClient {
  getUsers(): Promise<ChatUser[]> {
    return this.get<ChatUser[]>('/chat/users')
  }

  getPrivateUnreadCounts(): Promise<ChatUnreadCounts> {
    return this.get<ChatUnreadCounts>('/chat/private/unread-counts')
  }

  getPrivateMessages(
    partnerId: number,
    query: ChatHistoryQuery = { limit: 100 },
  ): Promise<PrivateChatMessage[]> {
    return this.get<PrivateChatMessage[]>(
      `/chat/private/${encodeURIComponent(partnerId)}/messages`,
      { params: query },
    )
  }

  createPrivateMessage(
    partnerId: number,
    input: CreatePrivateMessageInput,
  ): Promise<PrivateChatMessage> {
    return this.post<PrivateChatMessage, CreatePrivateMessageInput>(
      `/chat/private/${encodeURIComponent(partnerId)}/messages`,
      input,
    )
  }

  markPrivateConversationAsRead(partnerId: number): Promise<ChatActionResult> {
    return this.post<ChatActionResult>(`/chat/private/${encodeURIComponent(partnerId)}/read`)
  }

  getGroups(): Promise<ChatGroup[]> {
    return this.get<ChatGroup[]>('/chat/groups')
  }

  createGroup(input: CreateChatGroupInput): Promise<ChatGroup> {
    return this.post<ChatGroup, CreateChatGroupInput>('/chat/groups', input)
  }

  patchGroup(groupId: string, input: PatchChatGroupInput): Promise<ChatGroup> {
    return this.patch<ChatGroup, PatchChatGroupInput>(
      `/chat/groups/${encodeURIComponent(groupId)}`,
      input,
    )
  }

  deleteGroup(groupId: string): Promise<ChatActionResult> {
    return this.delete<ChatActionResult>(`/chat/groups/${encodeURIComponent(groupId)}`)
  }

  clearGroupHistory(groupId: string): Promise<ChatActionResult> {
    return this.delete<ChatActionResult>(`/chat/groups/${encodeURIComponent(groupId)}/history`)
  }

  getGroupUnreadCounts(): Promise<ChatUnreadCounts> {
    return this.get<ChatUnreadCounts>('/chat/groups/unread-counts')
  }

  getGroupMessages(
    groupId: string,
    query: ChatHistoryQuery = { limit: 100 },
  ): Promise<ChatGroupMessage[]> {
    return this.get<ChatGroupMessage[]>(`/chat/groups/${encodeURIComponent(groupId)}/messages`, {
      params: query,
    })
  }

  createGroupMessage(groupId: string, input: CreateGroupMessageInput): Promise<ChatGroupMessage> {
    return this.post<ChatGroupMessage, CreateGroupMessageInput>(
      `/chat/groups/${encodeURIComponent(groupId)}/messages`,
      input,
    )
  }

  markGroupAsRead(groupId: string): Promise<ChatActionResult> {
    return this.post<ChatActionResult>(`/chat/groups/${encodeURIComponent(groupId)}/read`)
  }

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
