import type { TodoPriority } from '@/constants/todo-list/todoPriority'

export type TodoUser = {
  id: number
  username: string
  avatar: string | null
}

export type TodoTask = {
  id: string
  text: string
  priority: TodoPriority
  isDone: boolean
  isArchived: boolean
  createdBy: number
  creatorName: string
  assignees: TodoUser[]
  departments: TodoDepartment[]
  createdAt: string
  updatedAt: string
}

export type TodoTaskActionResult = { message: string }

export type TodoDepartment = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  color: string | null
}
