import type { ChatOrderType } from '@/constants/chat/chat.const'

export type { ChatOrderType }

export type ChatUser = {
  id: number
  username: string
  department: string | null
  avatar: string | null
}

export type PrivateChatMessage = {
  id: number
  senderId: number
  recipientId: number
  senderName: string | null
  recipientName: string | null
  text: string
  isMine: boolean
  createdAt: string
}

export type ChatGroup = {
  id: string
  name: string
  createdById: number | null
  createdByName: string | null
  members: ChatUser[]
  createdAt: string
  updatedAt: string
}

export type ChatGroupMessage = {
  id: number
  groupId: string
  userId: number
  username: string | null
  text: string
  isMine: boolean
  createdAt: string
}

export type ChatOrder = {
  id: string
  name: string | null
  customer: string | null
  department: string
  type: ChatOrderType
}

export type ChatOrderMessage = {
  id: number
  orderId: string
  userId: number
  username: string | null
  userDept: string | null
  userAvatar: string | null
  text: string
  deleted: boolean
  deletedAt: string | null
  deletedByName: string | null
  readBy: string[]
  isMine: boolean
  createdAt: string
}

export type ChatOrderTypingUser = {
  orderId: string
  userId: number
  username: string
  userAvatar: string | null
}

export type ChatUnreadCounts = Record<string, number>

export type ChatActionResult = {
  message: string
}
