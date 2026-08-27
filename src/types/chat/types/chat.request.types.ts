import type { ChatOrderType } from './chat.response.types'

export type ChatOrdersQuery = {
  department: string
  type: ChatOrderType
}

export type CreateOrderChatMessageInput = {
  text: string
}

