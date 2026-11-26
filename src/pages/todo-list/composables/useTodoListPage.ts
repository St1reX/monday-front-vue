import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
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
  TodoSource,
} from '@/types/todo-list/requests/todoList.request.types'
import type {
  TodoDepartment,
  TodoTask,
  TodoUser,
} from '@/types/todo-list/responses/todoList.response.types'
import { todoTaskInputSchema } from '@/types/todo-list/schemas/todoList.schema'

export function useTodoListPage() {
  const authStore = useAuthStore()
  const route = useRoute()
  const router = useRouter()
  const { canAccess } = useRequireAccess()
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const loader = useLoadSpinner()
  const tasks = ref<TodoTask[]>([])
  const users = ref<TodoUser[]>([])
  const departments = ref<TodoDepartment[]>([])
  const source = computed<TodoSource>({
    get: () => (route.query.source === 'departments' ? 'departments' : 'users'),
    set: (value) => {
      void router.replace({ query: { ...route.query, source: value } })
    },
  })
  const showArchive = ref(false)
  const search = ref('')
  const assigneeFilter = ref<number | 'me' | null>(null)
  const departmentFilter = ref<number | null>(null)
  const sortBy = ref<'priority' | 'newest'>('priority')
  const sortOptions = [
    { label: 'Najwyższy priorytet', value: 'priority' },
    { label: 'Najnowsze', value: 'newest' },
  ]
  const taskDialogVisible = ref(false)
  const editedTask = ref<TodoTask | null>(null)
  const formError = ref<string | null>(null)
  const loadError = ref<string | null>(null)
  const isSavingTask = ref(false)
  const pendingTaskIds = ref(new Set<string>())
  let loadRequestId = 0

  const canWrite = computed(() => canAccess(todoListAccess.write))
  const canManage = computed(() => canAccess(todoListAccess.manage))
  const canManageAssignments = computed(() => !editedTask.value || canManageTask(editedTask.value))
  const isLoading = loader.isLoading
  const isLoadingVisible = loader.isVisible
  const doneCount = computed(() => tasks.value.filter((task) => task.isDone).length)
  const assigneeOptions = computed(() => [
    { label: 'Przypisane do mnie', value: 'me' },
    { label: 'Wszystkie osoby', value: null },
    ...users.value.map((user) => ({ label: user.username, value: user.id })),
  ])
  const departmentOptions = computed(() => {
    const allDepartments = new Map(
      departments.value.map((department) => [department.id, department]),
    )
    for (const task of tasks.value) {
      for (const department of task.departments) allDepartments.set(department.id, department)
    }
    return [...allDepartments.values()].sort((first, second) =>
      first.name.localeCompare(second.name, 'pl'),
    )
  })
  const hasFilters = computed(
    () =>
      !!search.value.trim() ||
      (canWrite.value &&
        (source.value === 'users'
          ? assigneeFilter.value !== null
          : departmentFilter.value !== null)),
  )
  const assignedToMyDepartmentsCount = computed(
    () => tasks.value.filter(isAssignedToMyDepartment).length,
  )
  const assignedToMeCount = computed(
    () =>
      tasks.value.filter((task) => task.assignees.some((user) => user.id === authStore.user?.id))
        .length,
  )
  const filteredTasks = computed(() => {
    const query = search.value.trim().toLocaleLowerCase('pl')
    const assigneeId = assigneeFilter.value === 'me' ? authStore.user?.id : assigneeFilter.value
    return tasks.value
      .filter((task) => {
        if (!canWrite.value) return true
        return source.value === 'users'
          ? assigneeId === null || task.assignees.some((user) => user.id === assigneeId)
          : departmentFilter.value === null ||
              task.departments.some((department) => department.id === departmentFilter.value)
      })
      .filter((task) => !query || task.text.toLocaleLowerCase('pl').includes(query))
      .sort(
        (first, second) =>
          Number(first.isDone) - Number(second.isDone) ||
          (sortBy.value === 'priority' ? second.priority - first.priority : 0) ||
          second.createdAt.localeCompare(first.createdAt) ||
          first.id.localeCompare(second.id),
      )
  })

  onMounted(() => {
    void loadPage()
  })
  watch(showArchive, () => {
    void loadTasks()
  })
  watch(source, () => {
    assigneeFilter.value = null
    departmentFilter.value = null
    void loadTasks()
  })

  async function loadPage(): Promise<void> {
    await Promise.all([loadTasks(), loadUsers(), loadDepartments()])
  }

  async function loadDepartments(): Promise<void> {
    try {
      departments.value = await departmentsApiClient.getDepartments()
    } catch {
      // Błąd pobierania działów obsługuje globalny interceptor API.
    }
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
    const taskSource = source.value
    tasks.value = []
    loadError.value = null
    await loader.run(async () => {
      try {
        const rows = await todoListApiClient.getTasks({ isArchived, source: taskSource })
        if (requestId === loadRequestId) tasks.value = rows
      } catch (error) {
        if (requestId === loadRequestId) loadError.value = errorMessage(error)
      }
    })
  }

  function canManageTask(task: TodoTask): boolean {
    return canManage.value || task.createdBy === authStore.user?.id
  }

  function openCreateDialog(): void {
    editedTask.value = null
    formError.value = null
    taskDialogVisible.value = true
  }

  function resetFilters(): void {
    search.value = ''
    assigneeFilter.value = null
    departmentFilter.value = null
  }

  function openEditDialog(task: TodoTask): void {
    editedTask.value = task
    formError.value = null
    taskDialogVisible.value = true
  }

  async function saveTask(values: TodoTaskInput): Promise<void> {
    if (isSavingTask.value) return
    const validation = todoTaskInputSchema.safeParse(values)
    formError.value = null
    if (!validation.success) {
      formError.value = validation.error.issues[0]?.message ?? 'Uzupełnij zadanie.'
      return
    }

    const task = editedTask.value
    if (task && pendingTaskIds.value.has(task.id)) return
    isSavingTask.value = true
    if (task) pendingTaskIds.value.add(task.id)
    try {
      let savedTask: TodoTask
      if (task) {
        const input: TodoTaskPatch = {
          text: validation.data.text,
          priority: validation.data.priority,
        }
        if (canManageTask(task)) {
          input.assignees = validation.data.assignees
          input.departmentIds = validation.data.departmentIds
        }
        savedTask = await todoListApiClient.patchTask(task.id, input)
      } else {
        savedTask = await todoListApiClient.createTask(validation.data)
      }
      updateList(savedTask)
      const savedSource: TodoSource = savedTask.departments.length ? 'departments' : 'users'
      if (savedSource !== source.value) source.value = savedSource
      taskDialogVisible.value = false
      toast.success(task ? 'Zadanie zapisane' : 'Zadanie dodane')
    } catch (error) {
      formError.value = errorMessage(error)
    } finally {
      if (task) pendingTaskIds.value.delete(task.id)
      isSavingTask.value = false
    }
  }

  async function patchTask(task: TodoTask, input: TodoTaskPatch): Promise<void> {
    if (pendingTaskIds.value.has(task.id)) return
    pendingTaskIds.value.add(task.id)
    if (input.isDone !== undefined) {
      updateList({
        ...task,
        isDone: input.isDone,
        isArchived: input.isDone ? task.isArchived : false,
      })
    }
    try {
      updateList(await todoListApiClient.patchTask(task.id, input))
      if (input.isDone !== undefined) {
        toast.success(
          input.isDone ? 'Zadanie oznaczone jako zrobione' : 'Zadanie oznaczone jako niezrobione',
        )
      } else if (input.isArchived !== undefined) {
        toast.success(input.isArchived ? 'Zadanie zarchiwizowane' : 'Zadanie przywrócone na listę')
      }
    } catch (error) {
      if (input.isDone !== undefined) updateList(task)
      toast.error('Nie udało się zmienić zadania', errorMessage(error))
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
      canManageTask(task) ||
      task.assignees.some((user) => user.id === authStore.user?.id) ||
      isAssignedToMyDepartment(task)
    const taskSource: TodoSource = task.departments.length ? 'departments' : 'users'
    if (hasAccess && task.isArchived === showArchive.value && taskSource === source.value)
      tasks.value.push(task)
  }

  function isAssignedToMyDepartment(task: TodoTask): boolean {
    return task.departments.some((department) =>
      authStore.user?.access.departments.some((access) => access.departmentId === department.id),
    )
  }

  function errorMessage(error: unknown): string {
    return error instanceof ApiError ? error.message : 'Nie udało się wykonać operacji.'
  }

  return {
    canWrite,
    canManageTask,
    canManageAssignments,
    tasks,
    users,
    departments,
    departmentOptions,
    source,
    departmentFilter,
    assignedToMyDepartmentsCount,
    showArchive,
    search,
    assigneeFilter,
    assigneeOptions,
    sortBy,
    sortOptions,
    hasFilters,
    resetFilters,
    filteredTasks,
    doneCount,
    assignedToMeCount,
    taskDialogVisible,
    editedTask,
    formError,
    loadError,
    isSavingTask,
    pendingTaskIds,
    isLoading,
    isLoadingVisible,
    loadPage,
    openCreateDialog,
    openEditDialog,
    saveTask,
    patchTask,
    confirmDeleteTask,
  }
}
