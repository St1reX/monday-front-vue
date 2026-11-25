export type TodoUser = {
  id: number
  username: string
  avatar: string | null
}

export type TodoTask = {
  id: string
  text: string
  isDone: boolean
  isArchived: boolean
  createdBy: number
  creatorName: string
  assignees: TodoUser[]
  createdAt: string
  updatedAt: string
}

export type TodoTaskActionResult = { message: string }
