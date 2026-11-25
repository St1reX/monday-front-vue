import { ApiClient } from '@/api/ApiClient'
import type {
  GetTodoTasksQuery,
  TodoTaskInput,
  TodoTaskPatch,
} from '@/types/todo-list/requests/todoList.request.types'
import type {
  TodoTask,
  TodoTaskActionResult,
  TodoUser,
} from '@/types/todo-list/responses/todoList.response.types'

export class TodoListApiClient extends ApiClient {
  getUsers(): Promise<TodoUser[]> {
    return this.get<TodoUser[]>('/todo-list/users')
  }

  getTasks(query: GetTodoTasksQuery = {}): Promise<TodoTask[]> {
    return this.get<TodoTask[]>('/todo-list', { params: query })
  }

  createTask(input: TodoTaskInput): Promise<TodoTask> {
    return this.post<TodoTask, TodoTaskInput>('/todo-list', input, { showErrorToast: false })
  }

  patchTask(id: string, input: TodoTaskPatch): Promise<TodoTask> {
    return this.patch<TodoTask, TodoTaskPatch>(`/todo-list/${id}`, input, { showErrorToast: false })
  }

  deleteTask(id: string): Promise<TodoTaskActionResult> {
    return this.delete<TodoTaskActionResult>(`/todo-list/${id}`)
  }
}

export const todoListApiClient = new TodoListApiClient()
