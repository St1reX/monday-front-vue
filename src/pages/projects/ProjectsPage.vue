<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ClipboardList, FolderKanban, MessageCircle, Plus, Search, Users } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { projectsApiClient } from '@/api/projects/ProjectsApiClient'
import { ApiError } from '@/api/errors'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { projectTaskStatusFilterAll } from '@/constants/projects/projects.const'
import { useAuthStore } from '@/stores/auth.store'
import {
  projectCommentSchema,
  projectTaskFormSchema,
} from '@/types/projects/schemas/projects.schema'
import type { ProjectTaskInput } from '@/types/projects/types/projects.request.types'
import type {
  ProjectComment,
  ProjectStatus,
  ProjectTask,
  ProjectUnreadCounts,
  ProjectUser,
} from '@/types/projects/types/projects.response.types'
import type { ProjectTaskFormValues } from '@/types/projects/types/projects.view.types'
import ProjectTaskCard from './components/ProjectTaskCard.vue'
import ProjectTaskDetail from './components/ProjectTaskDetail.vue'
import ProjectTaskDialog from './components/ProjectTaskDialog.vue'
import ProjectStatusSidebar from './components/ProjectStatusSidebar.vue'

const authStore = useAuthStore()
const toast = useAppToast()
const appConfirm = useAppConfirm()
const pageLoader = useLoadSpinner()
const taskLoader = useLoadSpinner()

const tasks = ref<ProjectTask[]>([])
const users = ref<ProjectUser[]>([])
const statuses = ref<ProjectStatus[]>([])
const unreadCounts = ref<ProjectUnreadCounts>({})
const selectedTask = ref<ProjectTask | null>(null)
const selectedStatus = ref(projectTaskStatusFilterAll)
const search = ref('')
const taskDialogVisible = ref(false)
const editedTask = ref<ProjectTask | null>(null)
const formError = ref<string | null>(null)
const isSavingTask = ref(false)
const isSavingComment = ref(false)

const canWriteProjects = computed(() =>
  authStore.hasModuleAccess(modules.projects, accessLevels.write),
)
const canManageProjects = computed(() =>
  authStore.hasModuleAccess(modules.projects, accessLevels.manage),
)
const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
const isTaskLoadingVisible = computed(() => taskLoader.isVisible.value)
const openTasksCount = computed(() => tasks.value.filter((task) => !task.status.isTerminal).length)
const commentsCount = computed(() =>
  tasks.value.reduce((sum, task) => sum + (task.comments?.length ?? 0), 0),
)
const filteredTasks = computed(() => {
  const normalizedSearch = search.value.trim().toLowerCase()

  return tasks.value.filter((task) => {
    const matchesStatus =
      selectedStatus.value === projectTaskStatusFilterAll ||
      task.status.code === selectedStatus.value
    const matchesSearch =
      !normalizedSearch ||
      task.title.toLowerCase().includes(normalizedSearch) ||
      (task.description ?? '').toLowerCase().includes(normalizedSearch) ||
      (task.creatorName ?? '').toLowerCase().includes(normalizedSearch)

    return matchesStatus && matchesSearch
  })
})

onMounted(() => {
  void loadPageData()
})

async function loadPageData(): Promise<void> {
  await pageLoader.run(async () => {
    const [taskRows, userRows, statusRows, unreadRows] = await Promise.all([
      projectsApiClient.getTasks(),
      projectsApiClient.getUsers(),
      projectsApiClient.getStatuses(),
      projectsApiClient.getUnreadCounts(),
    ])

    tasks.value = taskRows
    users.value = userRows
    statuses.value = statusRows
    unreadCounts.value = unreadRows

    if (selectedTask.value) {
      selectedTask.value = taskRows.find((task) => task.id === selectedTask.value?.id) ?? null
    }
  })
}

function openCreateDialog(): void {
  formError.value = null
  editedTask.value = null
  taskDialogVisible.value = true
}

function openEditDialog(task: ProjectTask): void {
  formError.value = null
  editedTask.value = task
  taskDialogVisible.value = true
}

async function saveTask(values: ProjectTaskFormValues): Promise<void> {
  formError.value = null
  const validationResult = projectTaskFormSchema.safeParse(values)

  if (!validationResult.success) {
    formError.value = validationResult.error.issues[0]?.message ?? 'Uzupełnij dane zadania.'
    return
  }

  const input: ProjectTaskInput = {
    title: validationResult.data.title,
    description: validationResult.data.description,
    status: validationResult.data.status ?? undefined,
    assignees: validationResult.data.assignees,
  }
  isSavingTask.value = true

  try {
    if (values.id) {
      const updatedTask = await projectsApiClient.patchTask(values.id, input)
      upsertTask(updatedTask)
      selectedTask.value = updatedTask
    } else {
      const createdTask = await projectsApiClient.createTask(input)
      const fullTask = await projectsApiClient.getTask(createdTask.id)
      tasks.value = [fullTask, ...tasks.value]
      selectedTask.value = fullTask
    }

    taskDialogVisible.value = false
    toast.success('Zadanie zapisane', 'Lista projektów została zaktualizowana.')
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać zadania.'
  } finally {
    isSavingTask.value = false
  }
}

function confirmDeleteTask(task: ProjectTask): void {
  appConfirm.require({
    header: 'Usunąć zadanie?',
    message: `Czy na pewno chcesz usunąć „${task.title}”?`,
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteTask(task)
    },
  })
}

async function deleteTask(task: ProjectTask): Promise<void> {
  await projectsApiClient.deleteTask(task.id)
  tasks.value = tasks.value.filter((item) => item.id !== task.id)

  if (selectedTask.value?.id === task.id) {
    selectedTask.value = null
  }

  toast.success('Zadanie usunięte', 'Projekt zniknął z listy.')
}

async function selectTask(task: ProjectTask): Promise<void> {
  await taskLoader.run(async () => {
    const fullTask = await projectsApiClient.getTask(task.id)
    selectedTask.value = fullTask
    upsertTask(fullTask)

    if (unreadCounts.value[task.id]) {
      await projectsApiClient.markTaskAsRead(task.id)
      const { [task.id]: _removed, ...rest } = unreadCounts.value
      unreadCounts.value = rest
    }
  })
}

async function changeTaskStatus(task: ProjectTask, status: string): Promise<void> {
  isSavingTask.value = true

  try {
    const updatedTask = await projectsApiClient.patchTask(task.id, { status })
    upsertTask(updatedTask)
    selectedTask.value = updatedTask
    toast.success('Status zmieniony', 'Zadanie ma nowy etap.')
  } finally {
    isSavingTask.value = false
  }
}

async function addComment(task: ProjectTask, comment: string, image: File | null): Promise<void> {
  const validationResult = projectCommentSchema.safeParse({ comment })

  if (!validationResult.success) {
    return
  }

  isSavingComment.value = true

  try {
    const savedComment = await projectsApiClient.addComment(task.id, validationResult.data, image)
    const comments = [...(task.comments ?? []), savedComment]
    const updatedTask = { ...task, comments, updatedAt: savedComment.createdAt }

    upsertTask(updatedTask)
    selectedTask.value = updatedTask
    toast.success('Komentarz dodany', 'Dopisano aktualizację do zadania.')
  } finally {
    isSavingComment.value = false
  }
}

function confirmDeleteComment(task: ProjectTask, comment: ProjectComment): void {
  appConfirm.require({
    header: 'Usunąć komentarz?',
    message: 'Ta operacja usunie komentarz oraz załączony obraz.',
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteComment(task, comment)
    },
  })
}

async function deleteComment(task: ProjectTask, comment: ProjectComment): Promise<void> {
  await projectsApiClient.deleteComment(task.id, comment.id)
  const updatedTask = {
    ...task,
    comments: (task.comments ?? []).filter((item) => item.id !== comment.id),
  }

  upsertTask(updatedTask)
  selectedTask.value = updatedTask
  toast.success('Komentarz usunięty', 'Wątek zadania został uporządkowany.')
}

function upsertTask(task: ProjectTask): void {
  const exists = tasks.value.some((item) => item.id === task.id)

  tasks.value = exists
    ? tasks.value.map((item) => (item.id === task.id ? task : item))
    : [task, ...tasks.value]
}
</script>

<template>
  <main class="projects-page">
    <section class="projects-page__hero">
      <div>
        <Tag class="projects-page__tag" value="Projekty" />
        <h1>Zadania projektowe</h1>
        <p>Planowanie, przypisania, statusy i komentarze w jednym spokojnym widoku roboczym.</p>
      </div>

      <div class="projects-page__summary">
        <div>
          <ClipboardList :size="20" />
          <span>Otwarte</span>
          <strong>{{ openTasksCount }}</strong>
        </div>
        <div>
          <MessageCircle :size="20" />
          <span>Komentarze</span>
          <strong>{{ commentsCount }}</strong>
        </div>
        <div>
          <Users :size="20" />
          <span>Użytkownicy</span>
          <strong>{{ users.length }}</strong>
        </div>
      </div>
    </section>

    <section class="projects-page__toolbar">
      <div class="projects-page__search">
        <Search :size="18" />
        <InputText v-model="search" placeholder="Szukaj po tytule, opisie lub autorze" fluid />
      </div>

      <div class="projects-page__toolbar-actions">
        <Button
          v-if="canWriteProjects"
          type="button"
          label="Nowe zadanie"
          @click="openCreateDialog"
        >
          <template #icon>
            <Plus :size="17" />
          </template>
        </Button>
      </div>
    </section>

    <section class="projects-page__workspace">
      <ProjectStatusSidebar
        :statuses="statuses"
        :tasks="tasks"
        :selected-status="selectedStatus"
        :unread-counts="unreadCounts"
        @select="selectedStatus = $event"
      />

      <section class="projects-page__list">
        <header class="projects-page__list-header">
          <div>
            <FolderKanban :size="18" />
            <strong>Zadania</strong>
          </div>
          <small>{{ filteredTasks.length }} pozycji</small>
        </header>

        <div v-if="isPageLoadingVisible" class="projects-page__loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie projektów" />
        </div>

        <Message v-else-if="!filteredTasks.length" severity="info">
          Brak zadań dla wybranych filtrów.
        </Message>

        <div v-else class="projects-page__tasks">
          <ProjectTaskCard
            v-for="task in filteredTasks"
            :key="task.id"
            :task="task"
            :is-selected="selectedTask?.id === task.id"
            :unread-count="unreadCounts[task.id] ?? 0"
            @select="selectTask"
          />
        </div>
      </section>

      <div class="projects-page__detail-shell">
        <div v-if="isTaskLoadingVisible" class="projects-page__detail-loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie zadania" />
        </div>
        <ProjectTaskDetail
          v-else
          :task="selectedTask"
          :statuses="statuses"
          :can-write="canWriteProjects"
          :can-manage="canManageProjects"
          :current-user-id="authStore.user?.id"
          :is-saving="isSavingTask"
          :is-comment-saving="isSavingComment"
          @edit="openEditDialog"
          @delete="confirmDeleteTask"
          @status-change="changeTaskStatus"
          @add-comment="addComment"
          @delete-comment="confirmDeleteComment"
        />
      </div>
    </section>

    <ProjectTaskDialog
      v-model:visible="taskDialogVisible"
      :task="editedTask"
      :statuses="statuses"
      :users="users"
      :error="formError"
      :is-saving="isSavingTask"
      @submit="saveTask"
    />
  </main>
</template>

<style scoped>
.projects-page {
  display: grid;
  gap: 22px;
}

.projects-page__hero {
  min-height: 300px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 460px);
  align-items: end;
  gap: 26px;
  padding: clamp(28px, 5vw, 54px);
  border: 1px solid rgba(18, 31, 104, 0.12);
  border-radius: 10px;
  background:
    linear-gradient(
      115deg,
      rgba(18, 31, 104, 0.96),
      rgba(37, 39, 51, 0.82) 52%,
      rgba(237, 28, 36, 0.78)
    ),
    radial-gradient(circle at 82% 18%, rgba(255, 255, 255, 0.24), transparent 22rem);
  color: var(--color-white);
  box-shadow: 0 26px 64px rgba(18, 31, 104, 0.2);
}

.projects-page__tag {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.13);
  color: var(--color-white);
}

.projects-page__hero h1 {
  margin: 18px 0 0;
  font-size: clamp(2.35rem, 5vw, 4.7rem);
  font-weight: 950;
  line-height: 0.96;
}

.projects-page__hero p {
  max-width: 660px;
  margin: 18px 0 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.7;
}

.projects-page__summary {
  display: grid;
  gap: 10px;
}

.projects-page__summary div {
  min-height: 70px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 12px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
}

.projects-page__summary span {
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.76rem;
  font-weight: 850;
  text-transform: uppercase;
}

.projects-page__summary strong {
  grid-column: 2;
  font-size: 1.08rem;
  font-weight: 950;
}

.projects-page__toolbar {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.projects-page__search {
  min-width: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 9px;
  color: var(--app-text-muted);
}

.projects-page__toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.projects-page__workspace {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(320px, 0.95fr) minmax(360px, 1.25fr);
  gap: 14px;
  align-items: start;
}

.projects-page__list {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.projects-page__list-header,
.projects-page__list-header div {
  display: flex;
  align-items: center;
}

.projects-page__list-header {
  justify-content: space-between;
  gap: 12px;
}

.projects-page__list-header div {
  gap: 8px;
  color: var(--app-text);
}

.projects-page__list-header strong {
  font-size: 1rem;
  font-weight: 950;
}

.projects-page__list-header small {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 800;
}

.projects-page__tasks {
  max-height: 760px;
  display: grid;
  gap: 10px;
  overflow: auto;
  padding-right: 2px;
}

.projects-page__loading,
.projects-page__detail-loading {
  min-height: 240px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.projects-page__detail-shell {
  position: sticky;
  top: 110px;
}

@media (max-width: 1220px) {
  .projects-page__workspace {
    grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
  }

  .projects-page__detail-shell {
    position: static;
    grid-column: 1 / -1;
  }
}

@media (max-width: 900px) {
  .projects-page__hero,
  .projects-page__toolbar,
  .projects-page__workspace {
    grid-template-columns: 1fr;
  }

  .projects-page__hero {
    min-height: auto;
  }

  .projects-page__toolbar-actions {
    justify-content: flex-start;
  }
}
</style>
