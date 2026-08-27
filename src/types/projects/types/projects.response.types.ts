export type ProjectStatus = {
  id: number
  scope: string
  code: string
  label: string
  color: string | null
  icon: string | null
  sortOrder: number
  isDefault: boolean
  isTerminal: boolean
  active: boolean
  departmentId: number | null
  createdAt: string
  updatedAt: string
}

export type ProjectUser = {
  id: number
  username: string
  avatar: string | null
}

export type ProjectAssignee = {
  id: number
  username: string | null
  avatar: string | null
  assignedAt?: string
}

export type ProjectComment = {
  id: number
  taskId: string
  userId: number
  comment: string
  image: string | null
  username: string | null
  avatar: string | null
  createdAt: string
}

export type ProjectTask = {
  id: string
  title: string
  description: string | null
  status: ProjectStatus
  createdBy: number
  creatorName: string | null
  assignees: ProjectAssignee[]
  comments?: ProjectComment[]
  createdAt: string
  updatedAt: string
}

export type ProjectUnreadCounts = Record<string, number>

export type ProjectActionResult = {
  message: string
}

export type CreateProjectTaskResult = {
  id: string
}
