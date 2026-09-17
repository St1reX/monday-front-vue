import type { ChatOrderType } from '../responses/chat.response.types'

export type ChatOrdersQuery = {
  department: string
  type: ChatOrderType
}

export type ChatHistoryQuery = {
  limit?: number
}

export type CreatePrivateMessageInput = {
  text: string
}

export type CreateChatGroupInput = {
  name: string
  memberIds: number[]
}

export type PatchChatGroupInput = CreateChatGroupInput

export type CreateGroupMessageInput = {
  text: string
}

export type CreateOrderChatMessageInput = {
  text: string
}
