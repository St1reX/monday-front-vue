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

export type ChatOrderMessageCounts = {
  total: Record<string, number>
  unread: ChatUnreadCounts
}

export type ChatActionResult = {
  message: string
}
