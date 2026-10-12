import { computed, onMounted, ref } from 'vue'

import { ApiError } from '@/api/errors'
import { projectsApiClient } from '@/api/projects/ProjectsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { projectStatusFilterAll } from '@/constants/projects/projects.const'
import { useAuthStore } from '@/stores/auth.store'
import {
  projectCommentSchema,
  projectFormSchema,
} from '@/types/projects/schemas/projects.schema'
import type { ProjectInput } from '@/types/projects/requests/projects.request.types'
import type {
  Project,
  ProjectComment,
  ProjectStatus,
  ProjectUnreadCounts,
  ProjectUser,
} from '@/types/projects/responses/projects.response.types'
import type { ProjectFormValues } from '@/types/projects/views/projects.view.types'

export function useProjectsPage() {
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

  return {
    addComment,
    authStore,
    canManageEditedProject,
    canManageProjects,
    canWriteProjects,
    changeProjectStatus,
    commentsCount,
    confirmDeleteComment,
    confirmDeleteProject,
    editedProject,
    filteredProjects,
    formError,
    isPageLoadingVisible,
    isProjectLoadingVisible,
    isSavingComment,
    isSavingProject,
    openCreateDialog,
    openEditDialog,
    openProjectsCount,
    projectDialogVisible,
    projects,
    saveProject,
    search,
    selectedProject,
    selectedStatus,
    selectProject,
    statuses,
    unreadCounts,
    users,
  }
}
