import { computed, onMounted, ref, watch } from 'vue'
import { ApiError } from '@/api/errors'
import { todoListApiClient } from '@/api/todo-list/TodoListApiClient'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import { todoListAccess } from '@/constants/access'
import { useAuthStore } from '@/stores/auth.store'
import type {
  TodoTaskInput,
  TodoTaskPatch,
} from '@/types/todo-list/requests/todoList.request.types'
import type { TodoTask, TodoUser } from '@/types/todo-list/responses/todoList.response.types'
import { todoTaskInputSchema } from '@/types/todo-list/schemas/todoList.schema'

export function useTodoListPage() {
  const authStore = useAuthStore()
  const { canAccess } = useRequireAccess()
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const loader = useLoadSpinner()
  const tasks = ref<TodoTask[]>([])
  const users = ref<TodoUser[]>([])
  const showArchive = ref(false)
  const search = ref('')
  const editingTaskId = ref<string | null>(null)
  const taskErrors = ref<Record<string, string>>({})
  const createError = ref<string | null>(null)
  const loadError = ref<string | null>(null)
  const isCreating = ref(false)
  const createFormKey = ref(0)
  const pendingTaskIds = ref(new Set<string>())
  let loadRequestId = 0

  const canWrite = computed(() => canAccess(todoListAccess.write))
  const canManage = computed(() => canAccess(todoListAccess.manage))
  const isLoading = loader.isLoading
  const isLoadingVisible = loader.isVisible
  const doneCount = computed(() => tasks.value.filter((task) => task.isDone).length)
  const filteredTasks = computed(() => {
    const query = search.value.trim().toLocaleLowerCase('pl')
    return tasks.value
      .filter(
        (task) =>
          !query ||
          task.text.toLocaleLowerCase('pl').includes(query) ||
          task.assignees.some((user) => user.username.toLocaleLowerCase('pl').includes(query)),
      )
      .sort(
        (first, second) =>
          Number(first.isDone) - Number(second.isDone) ||
          second.createdAt.localeCompare(first.createdAt) ||
          first.id.localeCompare(second.id),
      )
  })

  onMounted(() => {
    void loadPage()
  })
  watch(showArchive, () => {
    editingTaskId.value = null
    taskErrors.value = {}
    void loadTasks()
  })

  async function loadPage(): Promise<void> {
    await Promise.all([loadTasks(), loadUsers()])
  }

  async function loadUsers(): Promise<void> {
    try {
      users.value = await todoListApiClient.getUsers()
    } catch {
      // Błąd pobierania użytkowników obsługuje globalny interceptor API.
    }
  }

  async function loadTasks(): Promise<void> {
    const requestId = ++loadRequestId
    const isArchived = showArchive.value
    tasks.value = []
    loadError.value = null
    await loader.run(async () => {
      try {
        const rows = await todoListApiClient.getTasks({ isArchived })
        if (requestId === loadRequestId) tasks.value = rows
      } catch (error) {
        if (requestId === loadRequestId) loadError.value = errorMessage(error)
      }
    })
  }

  function canManageTask(task: TodoTask): boolean {
    return canManage.value || task.createdBy === authStore.user?.id
  }

  function startEditing(task: TodoTask): void {
    delete taskErrors.value[task.id]
    editingTaskId.value = task.id
  }

  async function createTask(values: TodoTaskInput): Promise<void> {
    if (isCreating.value || isLoading.value) return
    const validation = todoTaskInputSchema.safeParse(values)
    createError.value = null
    if (!validation.success) {
      createError.value = validation.error.issues[0]?.message ?? 'Uzupełnij zadanie.'
      return
    }

    isCreating.value = true
    try {
      const task = await todoListApiClient.createTask(validation.data)
      updateList(task)
      createFormKey.value += 1
      toast.success('Zadanie dodane')
    } catch (error) {
      createError.value = errorMessage(error)
    } finally {
      isCreating.value = false
    }
  }

  async function saveTask(task: TodoTask, values: TodoTaskInput): Promise<void> {
    const validation = todoTaskInputSchema.safeParse(values)
    if (!validation.success) {
      taskErrors.value[task.id] = validation.error.issues[0]?.message ?? 'Uzupełnij zadanie.'
      return
    }

    const input: TodoTaskPatch = { text: validation.data.text }
    if (canManageTask(task)) input.assignees = validation.data.assignees
    if ((await patchTask(task, input)) && editingTaskId.value === task.id) {
      editingTaskId.value = null
    }
  }

  async function patchTask(task: TodoTask, input: TodoTaskPatch): Promise<boolean> {
    if (pendingTaskIds.value.has(task.id)) return false
    pendingTaskIds.value.add(task.id)
    delete taskErrors.value[task.id]
    try {
      updateList(await todoListApiClient.patchTask(task.id, input))
      return true
    } catch (error) {
      taskErrors.value[task.id] = errorMessage(error)
      return false
    } finally {
      pendingTaskIds.value.delete(task.id)
    }
  }

  function confirmDeleteTask(task: TodoTask): void {
    confirm.require({
      header: 'Usunąć zadanie?',
      message: `Czy na pewno chcesz usunąć „${task.text}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (pendingTaskIds.value.has(task.id)) return
        pendingTaskIds.value.add(task.id)
        try {
          await todoListApiClient.deleteTask(task.id)
          tasks.value = tasks.value.filter((row) => row.id !== task.id)
          if (editingTaskId.value === task.id) editingTaskId.value = null
          toast.success('Zadanie usunięte')
        } catch {
          // Błąd usunięcia obsługuje globalny interceptor API.
        } finally {
          pendingTaskIds.value.delete(task.id)
        }
      },
    })
  }

  function updateList(task: TodoTask): void {
    tasks.value = tasks.value.filter((row) => row.id !== task.id)
    const hasAccess =
      canManageTask(task) || task.assignees.some((user) => user.id === authStore.user?.id)
    if (hasAccess && task.isArchived === showArchive.value) tasks.value.push(task)
  }

  function errorMessage(error: unknown): string {
    return error instanceof ApiError ? error.message : 'Nie udało się wykonać operacji.'
  }

  return {
    canWrite,
    canManageTask,
    tasks,
    users,
    showArchive,
    search,
    filteredTasks,
    doneCount,
    editingTaskId,
    taskErrors,
    createError,
    loadError,
    isCreating,
    createFormKey,
    pendingTaskIds,
    isLoading,
    isLoadingVisible,
    loadPage,
    startEditing,
    createTask,
    saveTask,
    patchTask,
    confirmDeleteTask,
  }
}
