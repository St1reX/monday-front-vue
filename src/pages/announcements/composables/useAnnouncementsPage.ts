import { computed, onMounted, reactive, ref } from 'vue'

import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { ApiError } from '@/api/errors'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels } from '@/constants/accessLevels'
import { defaultAnnouncementReactionCounts } from '@/constants/announcements/announcements.const'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import {
  announcementCommentSchema,
  announcementFormSchema,
} from '@/types/announcements/schemas/announcements.schema'
import type {
  Announcement,
  AnnouncementComment,
  AnnouncementReaction,
  AnnouncementStats,
  AnnouncementTarget,
} from '@/types/announcements/types/announcements.response.types'
import type { AnnouncementFormValues } from '@/types/announcements/types/announcements.view.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import { getPlainTextFromHtml, sanitizeAnnouncementContent } from '../announcementUtils'

export function useAnnouncementsPage() {
  const authStore = useAuthStore()
  const toast = useAppToast()
  const appConfirm = useAppConfirm()
  const pageLoader = useLoadSpinner()
  const statsLoader = useLoadSpinner()

  const announcements = ref<Announcement[]>([])
  const targets = ref<AnnouncementTarget[]>([])
  const formDialogVisible = ref(false)
  const statsDialogVisible = ref(false)
  const formError = ref<string | null>(null)
  const stats = ref<AnnouncementStats[]>([])
  const selectedStatsAnnouncement = ref<Announcement | null>(null)
  const isSaving = ref(false)
  const isDeleting = ref(false)
  const isMarkingAllRead = ref(false)
  const pendingReadIds = ref<number[]>([])
  const pendingReactionIds = ref<number[]>([])
  const pendingCommentIds = ref<number[]>([])

  const form = reactive<AnnouncementFormValues>({
    title: '',
    content: '',
    targetUserIds: [],
  })

  const canManageAnnouncements = computed(
    () =>
      authStore.user?.department === allDepartments ||
      authStore.hasModuleAccess(modules.announcements, accessLevels.manage),
  )
  const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
  const isStatsLoadingVisible = computed(() => statsLoader.isVisible.value)
  const unreadCount = computed(
    () => announcements.value.filter((announcement) => announcement.isRead === false).length,
  )
  const readStats = computed(() => {
    const total = stats.value.length
    const read = stats.value.filter((item) => item.isRead).length

    return {
      total,
      read,
      percent: total ? Math.round((read / total) * 100) : 0,
    }
  })
  const formTitle = computed(() => (form.id ? 'Edytuj ogłoszenie' : 'Nowe ogłoszenie'))
  const targetSummary = computed(() =>
    form.targetUserIds.length === 0
      ? 'Wszyscy użytkownicy'
      : `${form.targetUserIds.length} odbiorców`,
  )

  onMounted(() => {
    void loadPageData()
  })

  async function loadPageData(): Promise<void> {
    await pageLoader.run(async () => {
      const announcementRows = await announcementsApiClient.getAnnouncements()
      const targetRows = canManageAnnouncements.value ? await announcementsApiClient.getTargets() : []

      announcements.value = announcementRows.map(normalizeAnnouncement)
      targets.value = targetRows
    })
  }

  function openCreateDialog(): void {
    resetForm()
    formDialogVisible.value = true
  }

  function openEditDialog(announcement: Announcement): void {
    formError.value = null
    Object.assign(form, {
      id: announcement.id,
      title: announcement.title,
      content: announcement.content,
      targetUserIds: announcement.targetUsers.map((target) => target.id),
    })
    formDialogVisible.value = true
  }

  function resetForm(): void {
    formError.value = null
    Object.assign(form, {
      id: undefined,
      title: '',
      content: '',
      targetUserIds: [],
    })
  }

  async function saveAnnouncement(): Promise<void> {
    formError.value = null
    const sanitizedContent = sanitizeAnnouncementContent(form.content)

    if (!getPlainTextFromHtml(sanitizedContent)) {
      formError.value = 'Podaj treść ogłoszenia.'
      return
    }

    const validationResult = announcementFormSchema.safeParse({
      ...form,
      content: sanitizedContent,
    })

    if (!validationResult.success) {
      formError.value = validationResult.error.issues[0]?.message ?? 'Uzupełnij dane ogłoszenia.'
      return
    }

    isSaving.value = true

    try {
      const savedAnnouncement = form.id
        ? await announcementsApiClient.updateAnnouncement(form.id, validationResult.data)
        : await announcementsApiClient.createAnnouncement(validationResult.data)

      upsertAnnouncement(savedAnnouncement)
      formDialogVisible.value = false
      toast.success('Ogłoszenie zapisane', 'Komunikat jest gotowy na tablicy.')
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zapisać ogłoszenia.'
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeleteAnnouncement(announcement: Announcement): void {
    appConfirm.require({
      header: 'Usunąć ogłoszenie?',
      message: `Czy na pewno chcesz usunąć „${announcement.title}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await deleteAnnouncement(announcement.id)
      },
    })
  }

  async function deleteAnnouncement(id: number): Promise<void> {
    isDeleting.value = true

    try {
      await announcementsApiClient.deleteAnnouncement(id)
      announcements.value = announcements.value.filter((announcement) => announcement.id !== id)
      toast.success('Ogłoszenie usunięte', 'Wpis zniknął z tablicy.')
    } finally {
      isDeleting.value = false
    }
  }

  async function markAsRead(announcement: Announcement): Promise<void> {
    if (announcement.isRead !== false || pendingReadIds.value.includes(announcement.id)) {
      return
    }

    pendingReadIds.value = [...pendingReadIds.value, announcement.id]

    try {
      await announcementsApiClient.markAsRead(announcement.id)
      patchAnnouncement(announcement.id, { isRead: true })
    } finally {
      pendingReadIds.value = pendingReadIds.value.filter((id) => id !== announcement.id)
    }
  }

  async function markAllAsRead(): Promise<void> {
    if (isMarkingAllRead.value || unreadCount.value === 0) {
      return
    }

    isMarkingAllRead.value = true

    try {
      const result = await announcementsApiClient.markAllAsRead()
      announcements.value = announcements.value.map((announcement) => ({
        ...announcement,
        isRead: true,
      }))
      toast.success('Oznaczono jako przeczytane', `Liczba wpisów: ${result.marked}.`)
    } finally {
      isMarkingAllRead.value = false
    }
  }

  async function toggleReaction(
    announcement: Announcement,
    reaction: AnnouncementReaction,
  ): Promise<void> {
    if (pendingReactionIds.value.includes(announcement.id)) {
      return
    }

    pendingReactionIds.value = [...pendingReactionIds.value, announcement.id]

    try {
      const result = await announcementsApiClient.toggleReaction(announcement.id, { reaction })
      patchAnnouncement(announcement.id, {
        reactions: result.reactions,
        userReaction: result.userReaction,
      })
    } finally {
      pendingReactionIds.value = pendingReactionIds.value.filter((id) => id !== announcement.id)
    }
  }

  async function submitComment(
    announcement: Announcement,
    parentCommentId?: number,
    value?: string,
  ): Promise<void> {
    const formKey = parentCommentId ?? announcement.id
    const validationResult = announcementCommentSchema.safeParse({
      comment: value,
      parentCommentId: parentCommentId ?? null,
    })

    if (!validationResult.success || pendingCommentIds.value.includes(formKey)) {
      return
    }

    pendingCommentIds.value = [...pendingCommentIds.value, formKey]

    try {
      const comment = await announcementsApiClient.addComment(announcement.id, validationResult.data)
      addCommentToAnnouncement(announcement.id, comment)
    } finally {
      pendingCommentIds.value = pendingCommentIds.value.filter((id) => id !== formKey)
    }
  }

  async function openStatsDialog(announcement: Announcement): Promise<void> {
    selectedStatsAnnouncement.value = announcement
    stats.value = []
    statsDialogVisible.value = true

    await statsLoader.run(async () => {
      stats.value = await announcementsApiClient.getStats(announcement.id)
    })
  }

  function upsertAnnouncement(announcement: Announcement): void {
    const normalizedAnnouncement = normalizeAnnouncement(announcement)
    const currentAnnouncement = announcements.value.find((item) => item.id === announcement.id)
    const mergedAnnouncement = currentAnnouncement
      ? {
          ...currentAnnouncement,
          ...normalizedAnnouncement,
          reactions: currentAnnouncement.reactions,
          userReaction: currentAnnouncement.userReaction,
          comments: currentAnnouncement.comments,
          commentsCount: currentAnnouncement.commentsCount,
        }
      : normalizedAnnouncement

    if (!currentAnnouncement) {
      announcements.value = [mergedAnnouncement, ...announcements.value]
      return
    }

    announcements.value = announcements.value.map((item) =>
      item.id === announcement.id ? mergedAnnouncement : item,
    )
  }

  function patchAnnouncement(id: number, patch: Partial<Announcement>): void {
    announcements.value = announcements.value.map((announcement) =>
      announcement.id === id ? { ...announcement, ...patch } : announcement,
    )
  }

  function addCommentToAnnouncement(id: number, comment: AnnouncementComment): void {
    announcements.value = announcements.value.map((announcement) => {
      if (announcement.id !== id) {
        return announcement
      }

      const comments = [...(announcement.comments ?? []), comment]

      return {
        ...announcement,
        comments,
        commentsCount: comments.length,
      }
    })
  }

  function normalizeAnnouncement(announcement: Announcement): Announcement {
    return {
      ...announcement,
      content: sanitizeAnnouncementContent(announcement.content),
      reactions: announcement.reactions ?? { ...defaultAnnouncementReactionCounts },
      userReaction: announcement.userReaction ?? null,
      comments: announcement.comments ?? [],
      commentsCount: announcement.commentsCount ?? announcement.comments?.length ?? 0,
    }
  }

  function getTargetAvatar(target: AnnouncementTarget): string | undefined {
    return resolveBackendAssetUrl(target.avatar) || undefined
  }

  return {
    announcements,
    canManageAnnouncements,
    confirmDeleteAnnouncement,
    form,
    formDialogVisible,
    formError,
    formTitle,
    getTargetAvatar,
    isDeleting,
    isMarkingAllRead,
    isPageLoadingVisible,
    isSaving,
    isStatsLoadingVisible,
    markAllAsRead,
    markAsRead,
    openCreateDialog,
    openEditDialog,
    openStatsDialog,
    pendingCommentIds,
    pendingReactionIds,
    pendingReadIds,
    readStats,
    resetForm,
    saveAnnouncement,
    selectedStatsAnnouncement,
    stats,
    statsDialogVisible,
    submitComment,
    targetSummary,
    targets,
    toggleReaction,
    unreadCount,
  }
}
