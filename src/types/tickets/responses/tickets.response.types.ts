export type TicketMessage = {
  id: number
  sender: string | null
  userId: number
  text: string
  createdAt: string
  isAdmin: boolean
}

export type TicketDepartment = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  color: string | null
}

export type Ticket = {
  id: string
  title: string
  departmentId: number | null
  department: TicketDepartment | null
  status: TicketStatus
  createdAt: string
  updatedAt: string
  closedAt: string | null
  createdBy: string
  creatorId: number
  messages: TicketMessage[]
}

export type TicketStatus = {
  id: number
  code: string
  label: string
  color: string | null
  icon: string | null
  sortOrder: number
  isDefault: boolean
  isTerminal: boolean
}
