export type ChatOrderType = 'hurt' | 'braki'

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

export type ChatUnreadCounts = Record<string, number>

export type ChatActionResult = {
  message: string
}

