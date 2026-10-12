import { computed, onMounted, reactive, ref } from 'vue'

import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { ApiError } from '@/api/errors'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import { defaultAnnouncementReactionCounts } from '@/constants/announcements/announcements.const'
import { announcementFormSchema } from '@/types/announcements/schemas/announcements.schema'
import type {
  Announcement,
  AnnouncementTarget,
} from '@/types/announcements/responses/announcements.response.types'
import type { AnnouncementFormValues } from '@/types/announcements/views/announcements.view.types'
import {
  getPlainTextFromHtml,
  sanitizeAnnouncementContent,
} from '@/pages/announcements/announcementUtils'
import { useAdminAnnouncementDetails } from './useAdminAnnouncementDetails'
import { useAdminAnnouncementsFilters } from './useAdminAnnouncementsFilters'

export function useAdminAnnouncements() {
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const loader = useLoadSpinner()
  const announcements = ref<Announcement[]>([])
  const targets = ref<AnnouncementTarget[]>([])
  const formVisible = ref(false)
  const formError = ref<string | null>(null)
  const isSaving = ref(false)
  const isDeleting = ref(false)
  const form = reactive<AnnouncementFormValues>({ title: '', content: '', targetUserIds: [] })
  const filters = useAdminAnnouncementsFilters(announcements)
  const details = useAdminAnnouncementDetails()

  const unreadCount = computed(
    () => announcements.value.filter((item) => item.isRead === false).length,
  )
  const formTitle = computed(() => (form.id ? 'Edytuj ogłoszenie' : 'Nowe ogłoszenie'))
  const targetSummary = computed(() =>
    form.targetUserIds.length
      ? `${form.targetUserIds.length} wybranych odbiorców`
      : 'Wszyscy użytkownicy',
  )

  onMounted(() => void loadInitialData())

  async function loadInitialData(): Promise<void> {
    await loader.run(async () => {
      const [announcementRows, targetRows] = await Promise.all([
        announcementsApiClient.getAnnouncements(),
        announcementsApiClient.getTargets(),
      ])
      announcements.value = announcementRows.map(normalizeAnnouncement)
      targets.value = targetRows
      if (announcements.value[0]) {
        await details.selectAnnouncement(announcements.value[0])
      }
    })
  }

  function openCreateDialog(): void {
    resetForm()
    formVisible.value = true
  }

  function openEditDialog(announcement: Announcement): void {
    formError.value = null
    Object.assign(form, {
      id: announcement.id,
      title: announcement.title,
      content: announcement.content,
      targetUserIds: announcement.targetUsers.map((target) => target.id),
    })
    formVisible.value = true
  }

  function resetForm(): void {
    formError.value = null
    Object.assign(form, { id: undefined, title: '', content: '', targetUserIds: [] })
  }

  async function saveAnnouncement(): Promise<void> {
    const content = sanitizeAnnouncementContent(form.content)
    if (!getPlainTextFromHtml(content)) {
      formError.value = 'Podaj treść ogłoszenia.'
      return
    }

    const validation = announcementFormSchema.safeParse({ ...form, content })
    if (!validation.success) {
      formError.value = validation.error.issues[0]?.message ?? 'Uzupełnij dane ogłoszenia.'
      return
    }

    isSaving.value = true
    formError.value = null
    try {
      const announcement = form.id
        ? await announcementsApiClient.updateAnnouncement(form.id, validation.data)
        : await announcementsApiClient.createAnnouncement(validation.data)
      upsertAnnouncement(announcement)
      formVisible.value = false
      toast.success('Ogłoszenie zapisane', 'Zmiany są już widoczne na tablicy.')
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zapisać ogłoszenia.'
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeleteAnnouncement(announcement: Announcement): void {
    confirm.require({
      header: 'Usunąć ogłoszenie?',
      message: `Czy na pewno chcesz usunąć „${announcement.title}”?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        isDeleting.value = true
        try {
          await announcementsApiClient.deleteAnnouncement(announcement.id)
          announcements.value = announcements.value.filter((item) => item.id !== announcement.id)
          if (details.selectedAnnouncement.value?.id === announcement.id) {
            details.selectedAnnouncement.value = null
          }
          toast.success('Ogłoszenie usunięte', 'Wpis zniknął z tablicy.')
        } finally {
          isDeleting.value = false
        }
      },
    })
  }

  function upsertAnnouncement(announcement: Announcement): void {
    const normalized = normalizeAnnouncement(announcement)
    const current = announcements.value.find((item) => item.id === announcement.id)
    const next = current
      ? {
          ...current,
          ...normalized,
          reactions: current.reactions,
          comments: current.comments,
          commentsCount: current.commentsCount,
        }
      : normalized
    announcements.value = current
      ? announcements.value.map((item) => (item.id === announcement.id ? next : item))
      : [next, ...announcements.value]
    if (details.selectedAnnouncement.value?.id === announcement.id) {
      void details.selectAnnouncement(next)
    }
  }

  function normalizeAnnouncement(announcement: Announcement): Announcement {
    return {
      ...announcement,
      content: sanitizeAnnouncementContent(announcement.content),
      comments: announcement.comments ?? [],
      commentsCount: announcement.commentsCount ?? announcement.comments?.length ?? 0,
      reactions: announcement.reactions ?? { ...defaultAnnouncementReactionCounts },
      userReaction: announcement.userReaction ?? null,
    }
  }

  return {
    ...details,
    ...filters,
    announcements,
    confirmDeleteAnnouncement,
    form,
    formError,
    formTitle,
    formVisible,
    isDeleting,
    isLoading: computed(() => loader.isVisible.value),
    isSaving,
    openCreateDialog,
    openEditDialog,
    resetForm,
    saveAnnouncement,
    targetSummary,
    targets,
    unreadCount,
  }
}
