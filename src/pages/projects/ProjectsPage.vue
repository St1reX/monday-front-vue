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
import { projectStatusFilterAll } from '@/constants/projects/projects.const'
import { useAuthStore } from '@/stores/auth.store'
import {
  projectCommentSchema,
  projectFormSchema,
} from '@/types/projects/schemas/projects.schema'
import type { ProjectInput } from '@/types/projects/types/projects.request.types'
import type {
  ProjectComment,
  ProjectStatus,
  Project,
  ProjectUnreadCounts,
  ProjectUser,
} from '@/types/projects/types/projects.response.types'
import type { ProjectFormValues } from '@/types/projects/types/projects.view.types'
import ProjectCard from './components/ProjectCard.vue'
import ProjectDetail from './components/ProjectDetail.vue'
import ProjectDialog from './components/ProjectDialog.vue'
import ProjectStatusSidebar from './components/ProjectStatusSidebar.vue'

const authStore = useAuthStore()
const toast = useAppToast()
const appConfirm = useAppConfirm()
const pageLoader = useLoadSpinner()
const projectLoader = useLoadSpinner()

const projects = ref<Project[]>([])
const users = ref<ProjectUser[]>([])
const statuses = ref<ProjectStatus[]>([])
const unreadCounts = ref<ProjectUnreadCounts>({})
const selectedProject = ref<Project | null>(null)
const selectedStatus = ref(projectStatusFilterAll)
const search = ref('')
const projectDialogVisible = ref(false)
const editedProject = ref<Project | null>(null)
const formError = ref<string | null>(null)
const isSavingProject = ref(false)
const isSavingComment = ref(false)

const canWriteProjects = computed(() =>
  authStore.hasModuleAccess(modules.projects, accessLevels.write),
)
const canManageProjects = computed(() =>
  authStore.hasModuleAccess(modules.projects, accessLevels.manage),
)
const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
const isProjectLoadingVisible = computed(() => projectLoader.isVisible.value)
const openProjectsCount = computed(() => projects.value.filter((project) => !project.status.isTerminal).length)
const commentsCount = computed(() =>
  projects.value.reduce((sum, project) => sum + (project.comments?.length ?? 0), 0),
)
const filteredProjects = computed(() => {
  const normalizedSearch = search.value.trim().toLowerCase()

  return projects.value.filter((project) => {
    const matchesStatus =
      selectedStatus.value === projectStatusFilterAll ||
      project.status.code === selectedStatus.value
    const matchesSearch =
      !normalizedSearch ||
      project.title.toLowerCase().includes(normalizedSearch) ||
      (project.description ?? '').toLowerCase().includes(normalizedSearch) ||
      (project.creatorName ?? '').toLowerCase().includes(normalizedSearch)

    return matchesStatus && matchesSearch
  })
})
const canManageEditedProject = computed(() =>
  !editedProject.value || canManageProject(editedProject.value),
)

onMounted(() => {
  void loadPageData()
})

async function loadPageData(): Promise<void> {
  await pageLoader.run(async () => {
    const [projectRows, userRows, statusRows, unreadRows] = await Promise.all([
      projectsApiClient.getProjects(),
      projectsApiClient.getUsers(),
      projectsApiClient.getStatuses(),
      projectsApiClient.getUnreadCounts(),
    ])

    projects.value = projectRows
    users.value = userRows
    statuses.value = statusRows
    unreadCounts.value = unreadRows

    if (selectedProject.value) {
      selectedProject.value =
        projectRows.find((project) => project.id === selectedProject.value?.id) ?? null
    }
  })
}

function openCreateDialog(): void {
  formError.value = null
  editedProject.value = null
  projectDialogVisible.value = true
}

function openEditDialog(project: Project): void {
  formError.value = null
  editedProject.value = project
  projectDialogVisible.value = true
}

async function saveProject(values: ProjectFormValues): Promise<void> {
  formError.value = null
  const validationResult = projectFormSchema.safeParse(values)

  if (!validationResult.success) {
    formError.value =
      validationResult.error.issues[0]?.message ?? 'Uzupełnij dane projektu.'
    return
  }

  const input: ProjectInput = {
    title: validationResult.data.title,
    description: validationResult.data.description,
    status: validationResult.data.status ?? undefined,
    assignees: canManageEditedProject.value
      ? validationResult.data.assignees
      : undefined,
  }
  isSavingProject.value = true

  try {
    if (values.id) {
      const updatedProject = await projectsApiClient.patchProject(values.id, input)
      upsertProject(updatedProject)
      selectedProject.value = updatedProject
    } else {
      const createdProject = await projectsApiClient.createProject(input)
      const fullProject = await projectsApiClient.getProject(createdProject.id)
      projects.value = [fullProject, ...projects.value]
      selectedProject.value = fullProject
    }

    projectDialogVisible.value = false
    toast.success('Projekt zapisany', 'Lista projektów została zaktualizowana.')
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać projektu.'
  } finally {
    isSavingProject.value = false
  }
}

function confirmDeleteProject(project: Project): void {
  appConfirm.require({
    header: 'Usunąć projekt?',
    message: `Czy na pewno chcesz usunąć „${project.title}”?`,
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteProject(project)
    },
  })
}

function canManageProject(project: Project): boolean {
  return canManageProjects.value || project.createdBy === authStore.user?.id
}

async function deleteProject(project: Project): Promise<void> {
  await projectsApiClient.deleteProject(project.id)
  projects.value = projects.value.filter((item) => item.id !== project.id)

  if (selectedProject.value?.id === project.id) {
    selectedProject.value = null
  }

  toast.success('Projekt usunięty', 'Projekt zniknął z listy.')
}

async function selectProject(project: Project): Promise<void> {
  await projectLoader.run(async () => {
    const fullProject = await projectsApiClient.getProject(project.id)
    selectedProject.value = fullProject
    upsertProject(fullProject)

    if (unreadCounts.value[project.id]) {
      await projectsApiClient.markProjectAsRead(project.id)
      const { [project.id]: _removed, ...rest } = unreadCounts.value
      unreadCounts.value = rest
    }
  })
}

async function changeProjectStatus(project: Project, status: string): Promise<void> {
  isSavingProject.value = true

  try {
    const updatedProject = await projectsApiClient.patchProject(project.id, { status })
    upsertProject(updatedProject)
    selectedProject.value = updatedProject
    toast.success('Status zmieniony', 'Projekt ma nowy etap.')
  } finally {
    isSavingProject.value = false
  }
}

async function addComment(project: Project, comment: string, image: File | null): Promise<void> {
  const validationResult = projectCommentSchema.safeParse({ comment })

  if (!validationResult.success) {
    return
  }

  isSavingComment.value = true

  try {
    const savedComment = await projectsApiClient.addComment(project.id, validationResult.data, image)
    const comments = [...(project.comments ?? []), savedComment]
    const updatedProject = { ...project, comments, updatedAt: savedComment.createdAt }

    upsertProject(updatedProject)
    selectedProject.value = updatedProject
    toast.success('Komentarz dodany', 'Dopisano aktualizację do projektu.')
  } finally {
    isSavingComment.value = false
  }
}

function confirmDeleteComment(project: Project, comment: ProjectComment): void {
  appConfirm.require({
    header: 'Usunąć komentarz?',
    message: 'Ta operacja usunie komentarz oraz załączony obraz.',
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteComment(project, comment)
    },
  })
}

async function deleteComment(project: Project, comment: ProjectComment): Promise<void> {
  await projectsApiClient.deleteComment(project.id, comment.id)
  const updatedProject = {
    ...project,
    comments: (project.comments ?? []).filter((item) => item.id !== comment.id),
  }

  upsertProject(updatedProject)
  selectedProject.value = updatedProject
  toast.success('Komentarz usunięty', 'Wątek projektu został uporządkowany.')
}

function upsertProject(project: Project): void {
  const exists = projects.value.some((item) => item.id === project.id)

  projects.value = exists
    ? projects.value.map((item) => (item.id === project.id ? project : item))
    : [project, ...projects.value]
}
</script>

<template>
  <main class="projects-page">
    <section class="projects-page__hero">
      <div>
        <Tag class="projects-page__tag" value="Projekty" />
        <h1>Projekty</h1>
        <p>Planowanie, przypisania, statusy i komentarze w jednym widoku roboczym.</p>
      </div>

      <div class="projects-page__summary">
        <div>
          <ClipboardList :size="20" />
          <span>Otwarte</span>
          <strong>{{ openProjectsCount }}</strong>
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
          label="Nowy projekt"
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
        :projects="projects"
        :selected-status="selectedStatus"
        :unread-counts="unreadCounts"
        @select="selectedStatus = $event"
      />

      <section class="projects-page__list">
        <header class="projects-page__list-header">
          <div>
            <FolderKanban :size="18" />
            <strong>Projekty</strong>
          </div>
          <small>{{ filteredProjects.length }} pozycji</small>
        </header>

        <div v-if="isPageLoadingVisible" class="projects-page__loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie projektów" />
        </div>

        <Message v-else-if="!filteredProjects.length" severity="info">
          Brak projektów dla wybranych filtrów.
        </Message>

        <div v-else class="projects-page__projects">
          <ProjectCard
            v-for="project in filteredProjects"
            :key="project.id"
            :project="project"
            :is-selected="selectedProject?.id === project.id"
            :unread-count="unreadCounts[project.id] ?? 0"
            @select="selectProject"
          />
        </div>
      </section>

      <div class="projects-page__detail-shell">
        <div v-if="isProjectLoadingVisible" class="projects-page__detail-loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie projektu" />
        </div>
        <ProjectDetail
          v-else
          :project="selectedProject"
          :statuses="statuses"
          :can-write="canWriteProjects"
          :can-manage="canManageProjects"
          :current-user-id="authStore.user?.id"
          :is-saving="isSavingProject"
          :is-comment-saving="isSavingComment"
          @edit="openEditDialog"
          @delete="confirmDeleteProject"
          @status-change="changeProjectStatus"
          @add-comment="addComment"
          @delete-comment="confirmDeleteComment"
        />
      </div>
    </section>

    <ProjectDialog
      v-model:visible="projectDialogVisible"
      :project="editedProject"
      :statuses="statuses"
      :users="users"
      :can-manage-assignments="canManageEditedProject"
      :error="formError"
      :is-saving="isSavingProject"
      @submit="saveProject"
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

.projects-page__projects {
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
