import type { z } from 'zod'
import type {
  getTodoTasksQuerySchema,
  todoTaskInputSchema,
  todoTaskPatchSchema,
} from '@/types/todo-list/schemas/todoList.schema'

export type GetTodoTasksQuery = z.infer<typeof getTodoTasksQuerySchema>
export type TodoSource = NonNullable<GetTodoTasksQuery['source']>
export type TodoTaskInput = z.infer<typeof todoTaskInputSchema>
export type TodoTaskPatch = z.infer<typeof todoTaskPatchSchema>
