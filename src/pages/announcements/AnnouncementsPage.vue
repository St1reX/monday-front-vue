<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  BellRing,
  Check,
  CheckCheck,
  Frown,
  Heart,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'

import { ApiError } from '@/api/errors'
import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { accessLevels } from '@/constants/accessLevels'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { useAuthStore } from '@/stores/auth.store'
import {
  announcementReactions,
  type Announcement,
  type AnnouncementComment,
  type AnnouncementReaction,
  type AnnouncementReactionCounts,
  type AnnouncementStats,
  type AnnouncementTarget,
} from '@/types/announcements/types/announcements.response.types'
import type {
  AnnouncementFormValues,
  AnnouncementReactionOption,
} from '@/types/announcements/types/announcements.view.types'
import {
  announcementCommentSchema,
  announcementFormSchema,
} from '@/types/announcements/schemas/announcements.schema'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

const reactionOptions: AnnouncementReactionOption[] = [
  { key: announcementReactions.like, label: 'Lubię', icon: ThumbsUp },
  { key: announcementReactions.heart, label: 'Serce', icon: Heart },
  { key: announcementReactions.sad, label: 'Smutne', icon: Frown },
]

const emptyReactionCounts: AnnouncementReactionCounts = {
  like: 0,
  heart: 0,
  sad: 0,
}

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
const rootCommentForms = reactive<Record<number, string>>({})
const replyCommentForms = reactive<Record<number, string>>({})
const openReplyForms = ref<number[]>([])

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

    announcements.value = announcementRows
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
    content: htmlToEditableText(announcement.content),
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
  const validationResult = announcementFormSchema.safeParse(form)

  if (!validationResult.success) {
    formError.value = validationResult.error.issues[0]?.message ?? 'Uzupełnij dane ogłoszenia.'
    return
  }

  const input = {
    title: validationResult.data.title,
    content: toAnnouncementHtml(validationResult.data.content),
    targetUserIds: validationResult.data.targetUserIds,
  }
  isSaving.value = true

  try {
    const savedAnnouncement = form.id
      ? await announcementsApiClient.updateAnnouncement(form.id, input)
      : await announcementsApiClient.createAnnouncement(input)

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

async function submitComment(announcement: Announcement, parentCommentId?: number): Promise<void> {
  const formKey = parentCommentId ?? announcement.id
  const value = parentCommentId ? replyCommentForms[formKey] : rootCommentForms[formKey]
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

    if (parentCommentId) {
      replyCommentForms[formKey] = ''
      openReplyForms.value = openReplyForms.value.filter((id) => id !== parentCommentId)
    } else {
      rootCommentForms[formKey] = ''
    }
  } finally {
    pendingCommentIds.value = pendingCommentIds.value.filter((id) => id !== formKey)
  }
}

function toggleReplyForm(commentId: number): void {
  openReplyForms.value = openReplyForms.value.includes(commentId)
    ? openReplyForms.value.filter((id) => id !== commentId)
    : [...openReplyForms.value, commentId]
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
    reactions: announcement.reactions ?? { ...emptyReactionCounts },
    userReaction: announcement.userReaction ?? null,
    comments: announcement.comments ?? [],
    commentsCount: announcement.commentsCount ?? announcement.comments?.length ?? 0,
  }
}

function getReactionCounts(announcement: Announcement): AnnouncementReactionCounts {
  return announcement.reactions ?? emptyReactionCounts
}

function getRootComments(announcement: Announcement): AnnouncementComment[] {
  return (announcement.comments ?? []).filter((comment) => comment.parentCommentId === null)
}

function getCommentReplies(
  announcement: Announcement,
  parentCommentId: number,
): AnnouncementComment[] {
  return (announcement.comments ?? []).filter(
    (comment) => comment.parentCommentId === parentCommentId,
  )
}

function isPending(list: number[], id: number): boolean {
  return list.includes(id)
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function getAuthorName(announcement: Announcement): string {
  return announcement.creatorName ?? 'System'
}

function getTargetLabel(announcement: Announcement): string {
  return announcement.isForAll
    ? 'Wszyscy'
    : announcement.targetUsers.map((target) => target.username).join(', ')
}

function getUserInitial(username: string | null | undefined): string {
  return username?.charAt(0).toUpperCase() ?? '?'
}

function getTargetAvatar(target: AnnouncementTarget): string | undefined {
  return resolveBackendAssetUrl(target.avatar) || undefined
}

function sanitizeAnnouncementContent(content: string): string {
  const template = document.createElement('template')
  const allowedTags = new Set([
    'A',
    'B',
    'BR',
    'EM',
    'I',
    'LI',
    'OL',
    'P',
    'S',
    'STRONG',
    'U',
    'UL',
  ])

  template.innerHTML = content
  sanitizeNode(template.content, allowedTags)

  return template.innerHTML
}

function sanitizeNode(node: Node, allowedTags: Set<string>): void {
  Array.from(node.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      return
    }

    if (!(child instanceof HTMLElement)) {
      child.remove()
      return
    }

    if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') {
      child.remove()
      return
    }

    if (!allowedTags.has(child.tagName)) {
      sanitizeNode(child, allowedTags)
      child.replaceWith(...Array.from(child.childNodes))
      return
    }

    Array.from(child.attributes).forEach((attribute) => {
      const isAllowedHref = child.tagName === 'A' && attribute.name === 'href'
      if (!isAllowedHref) {
        child.removeAttribute(attribute.name)
      }
    })

    if (child.tagName === 'A') {
      const href = child.getAttribute('href') ?? ''
      if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('/')) {
        child.removeAttribute('href')
      }

      child.setAttribute('target', '_blank')
      child.setAttribute('rel', 'noopener noreferrer')
    }

    sanitizeNode(child, allowedTags)
  })
}

function toAnnouncementHtml(content: string): string {
  return escapeHtml(content.trim()).replace(/\r?\n/g, '<br>')
}

function htmlToEditableText(content: string): string {
  const template = document.createElement('template')
  template.innerHTML = content.replace(/<br\s*\/?>/gi, '\n')

  return template.content.textContent ?? ''
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
</script>

<template>
  <main class="announcements-page">
    <section class="announcements-page__hero">
      <div>
        <Tag class="announcements-page__tag" value="Ogłoszenia" />
        <h1>Tablica komunikatów</h1>
        <p>
          Publikuj informacje dla zespołu i domykaj odczyt, reakcje oraz komentarze w jednym widoku.
        </p>
      </div>

      <div class="announcements-page__summary">
        <div>
          <BellRing :size="20" />
          <span>Nieprzeczytane</span>
          <strong>{{ unreadCount }}</strong>
        </div>
        <div>
          <Users :size="20" />
          <span>Odbiorcy</span>
          <strong>{{ canManageAnnouncements ? targets.length : 'Widoczne' }}</strong>
        </div>
      </div>
    </section>

    <section class="announcements-page__toolbar">
      <div>
        <strong>Komunikaty</strong>
        <small>{{ announcements.length }} wpisów na tablicy</small>
      </div>

      <div class="announcements-page__toolbar-actions">
        <Button
          type="button"
          label="Oznacz wszystkie"
          severity="secondary"
          outlined
          :disabled="unreadCount === 0"
          :loading="isMarkingAllRead"
          @click="markAllAsRead"
        >
          <template #icon>
            <CheckCheck :size="17" />
          </template>
        </Button>
        <Button
          v-if="canManageAnnouncements"
          type="button"
          label="Nowe ogłoszenie"
          @click="openCreateDialog"
        >
          <template #icon>
            <Plus :size="17" />
          </template>
        </Button>
      </div>
    </section>

    <section class="announcements-page__content">
      <div v-if="isPageLoadingVisible" class="announcements-page__loading">
        <ProgressSpinner
          class="announcements-page__spinner"
          :stroke-width="4"
          aria-label="Ładowanie ogłoszeń"
        />
      </div>

      <Message v-else-if="!announcements.length" severity="info">
        Brak ogłoszeń na tablicy.
      </Message>

      <article
        v-for="announcement in announcements"
        v-else
        :key="announcement.id"
        class="announcements-page__card"
        :class="{ 'is-unread': announcement.isRead === false }"
      >
        <header class="announcements-page__card-header">
          <div>
            <div class="announcements-page__card-meta">
              <span>{{ formatDate(announcement.createdAt) }}</span>
              <span>{{ getAuthorName(announcement) }}</span>
              <span>{{ getTargetLabel(announcement) }}</span>
            </div>
            <h2>
              {{ announcement.title }}
              <Tag v-if="announcement.isRead === false" value="Nowe" severity="danger" />
            </h2>
          </div>

          <div v-if="canManageAnnouncements" class="announcements-page__card-actions">
            <Button
              type="button"
              aria-label="Statystyki"
              title="Statystyki"
              text
              @click="openStatsDialog(announcement)"
            >
              <Users :size="17" />
            </Button>
            <Button
              type="button"
              aria-label="Edytuj"
              title="Edytuj"
              text
              @click="openEditDialog(announcement)"
            >
              <Pencil :size="17" />
            </Button>
            <Button
              type="button"
              aria-label="Usuń"
              title="Usuń"
              severity="danger"
              text
              :loading="isDeleting"
              @click="confirmDeleteAnnouncement(announcement)"
            >
              <Trash2 :size="17" />
            </Button>
          </div>
        </header>

        <div
          class="announcements-page__body"
          v-html="sanitizeAnnouncementContent(announcement.content)"
        />

        <footer class="announcements-page__footer">
          <div class="announcements-page__reaction-bar">
            <Button
              v-for="reaction in reactionOptions"
              :key="reaction.key"
              type="button"
              class="announcements-page__reaction"
              :class="{ 'is-active': announcement.userReaction === reaction.key }"
              severity="secondary"
              outlined
              :disabled="isPending(pendingReactionIds, announcement.id)"
              @click="toggleReaction(announcement, reaction.key)"
            >
              <template #icon>
                <component :is="reaction.icon" :size="16" />
              </template>
              <span>{{ getReactionCounts(announcement)[reaction.key] }}</span>
            </Button>

            <span class="announcements-page__comment-count">
              <MessageCircle :size="16" />
              {{ announcement.commentsCount ?? announcement.comments?.length ?? 0 }}
            </span>

            <Button
              v-if="announcement.isRead === false"
              type="button"
              label="Przeczytane"
              severity="secondary"
              outlined
              :loading="isPending(pendingReadIds, announcement.id)"
              @click="markAsRead(announcement)"
            >
              <template #icon>
                <Check :size="17" />
              </template>
            </Button>
          </div>

          <section class="announcements-page__comments">
            <header>
              <strong>Komentarze</strong>
              <small>{{ announcement.commentsCount ?? announcement.comments?.length ?? 0 }}</small>
            </header>

            <div
              v-if="getRootComments(announcement).length"
              class="announcements-page__comment-list"
            >
              <div
                v-for="comment in getRootComments(announcement)"
                :key="comment.id"
                class="announcements-page__comment-thread"
              >
                <div class="announcements-page__comment">
                  <Avatar
                    class="announcements-page__comment-avatar"
                    :label="getUserInitial(comment.username)"
                    shape="square"
                  />
                  <div>
                    <div class="announcements-page__comment-meta">
                      <strong>{{ comment.username ?? 'Użytkownik' }}</strong>
                      <span>{{ formatDate(comment.createdAt) }}</span>
                    </div>
                    <p>{{ comment.comment }}</p>
                    <Button
                      type="button"
                      label="Odpowiedz"
                      size="small"
                      text
                      @click="toggleReplyForm(comment.id)"
                    />
                  </div>
                </div>

                <form
                  v-if="openReplyForms.includes(comment.id)"
                  class="announcements-page__comment-form announcements-page__reply-form"
                  @submit.prevent="submitComment(announcement, comment.id)"
                >
                  <InputText
                    v-model="replyCommentForms[comment.id]"
                    maxlength="1000"
                    placeholder="Odpowiedz..."
                    fluid
                  />
                  <Button
                    type="submit"
                    aria-label="Dodaj odpowiedź"
                    title="Dodaj odpowiedź"
                    :loading="isPending(pendingCommentIds, comment.id)"
                  >
                    <Send :size="16" />
                  </Button>
                </form>

                <div
                  v-if="getCommentReplies(announcement, comment.id).length"
                  class="announcements-page__replies"
                >
                  <div
                    v-for="reply in getCommentReplies(announcement, comment.id)"
                    :key="reply.id"
                    class="announcements-page__comment"
                  >
                    <Avatar
                      class="announcements-page__comment-avatar"
                      :label="getUserInitial(reply.username)"
                      shape="square"
                    />
                    <div>
                      <div class="announcements-page__comment-meta">
                        <strong>{{ reply.username ?? 'Użytkownik' }}</strong>
                        <span>{{ formatDate(reply.createdAt) }}</span>
                      </div>
                      <p>{{ reply.comment }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p v-else class="announcements-page__comments-empty">Brak komentarzy.</p>

            <form
              class="announcements-page__comment-form"
              @submit.prevent="submitComment(announcement)"
            >
              <InputText
                v-model="rootCommentForms[announcement.id]"
                maxlength="1000"
                placeholder="Dodaj komentarz..."
                fluid
              />
              <Button
                type="submit"
                aria-label="Dodaj komentarz"
                title="Dodaj komentarz"
                :loading="isPending(pendingCommentIds, announcement.id)"
              >
                <Send :size="16" />
              </Button>
            </form>
          </section>
        </footer>
      </article>
    </section>

    <Dialog
      v-model:visible="formDialogVisible"
      modal
      :draggable="false"
      :header="formTitle"
      class="announcements-page__dialog"
      @hide="resetForm"
    >
      <form class="announcements-page__form" @submit.prevent="saveAnnouncement">
        <Message v-if="formError" severity="error">
          {{ formError }}
        </Message>

        <label>
          <span>Tytuł</span>
          <InputText v-model="form.title" placeholder="Krótki tytuł komunikatu" fluid />
        </label>

        <label>
          <span>Treść</span>
          <Textarea
            v-model="form.content"
            rows="8"
            auto-resize
            placeholder="Treść ogłoszenia"
            fluid
          />
        </label>

        <label>
          <span>Odbiorcy</span>
          <MultiSelect
            v-model="form.targetUserIds"
            :options="targets"
            option-label="username"
            option-value="id"
            display="chip"
            filter
            fluid
            placeholder="Wszyscy"
          >
            <template #option="{ option }">
              <div class="announcements-page__target-option">
                <Avatar
                  :image="getTargetAvatar(option)"
                  :label="getTargetAvatar(option) ? undefined : getUserInitial(option.username)"
                  shape="square"
                />
                <span>{{ option.username }}</span>
              </div>
            </template>
          </MultiSelect>
          <small>{{ targetSummary }}</small>
        </label>

        <div class="announcements-page__dialog-actions">
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="formDialogVisible = false"
          >
            <template #icon>
              <X :size="17" />
            </template>
          </Button>
          <Button type="submit" label="Zapisz" :loading="isSaving">
            <template #icon>
              <Check :size="17" />
            </template>
          </Button>
        </div>
      </form>
    </Dialog>

    <Dialog
      v-model:visible="statsDialogVisible"
      modal
      :draggable="false"
      header="Statystyki ogłoszenia"
      class="announcements-page__stats-dialog"
    >
      <section class="announcements-page__stats">
        <div v-if="selectedStatsAnnouncement" class="announcements-page__stats-heading">
          <strong>{{ selectedStatsAnnouncement.title }}</strong>
          <span>
            Przeczytało {{ readStats.read }} z {{ readStats.total }} użytkowników ({{
              readStats.percent
            }}%)
          </span>
        </div>

        <div v-if="isStatsLoadingVisible" class="announcements-page__stats-loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie statystyk" />
        </div>

        <div v-else-if="stats.length" class="announcements-page__stats-table">
          <table>
            <thead>
              <tr>
                <th>Użytkownik</th>
                <th>Dział</th>
                <th>Status</th>
                <th>Data odczytu</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in stats" :key="item.username">
                <td>{{ item.username }}</td>
                <td>{{ item.department ?? '-' }}</td>
                <td>
                  <Tag
                    :value="item.isRead ? 'Przeczytane' : 'Nieprzeczytane'"
                    :severity="item.isRead ? 'success' : 'secondary'"
                  />
                </td>
                <td>{{ item.readAt ? formatDate(item.readAt) : '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <Message v-else severity="info"> Brak danych o odbiorcach tego ogłoszenia. </Message>
      </section>
    </Dialog>
  </main>
</template>

<style scoped>
.announcements-page {
  display: grid;
  gap: 22px;
}

.announcements-page__hero {
  min-height: 300px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 420px);
  align-items: end;
  gap: 26px;
  padding: clamp(28px, 5vw, 54px);
  border: 1px solid rgba(18, 31, 104, 0.12);
  border-radius: 10px;
  background:
    linear-gradient(
      115deg,
      rgba(18, 31, 104, 0.96),
      rgba(18, 31, 104, 0.76) 52%,
      rgba(237, 28, 36, 0.78)
    ),
    radial-gradient(circle at 82% 18%, rgba(255, 255, 255, 0.25), transparent 22rem);
  color: var(--color-white);
  box-shadow: 0 26px 64px rgba(18, 31, 104, 0.2);
}

.announcements-page__tag {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.13);
  color: var(--color-white);
}

.announcements-page__hero h1 {
  margin: 18px 0 0;
  font-size: clamp(2.4rem, 5vw, 4.8rem);
  font-weight: 950;
  line-height: 0.96;
}

.announcements-page__hero p {
  max-width: 660px;
  margin: 18px 0 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.7;
}

.announcements-page__summary {
  display: grid;
  gap: 10px;
}

.announcements-page__summary div {
  min-height: 74px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 12px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
}

.announcements-page__summary span {
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.76rem;
  font-weight: 850;
  text-transform: uppercase;
}

.announcements-page__summary strong {
  grid-column: 2;
  font-size: 1.08rem;
  font-weight: 950;
}

.announcements-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.announcements-page__toolbar strong,
.announcements-page__toolbar small {
  display: block;
}

.announcements-page__toolbar strong {
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.announcements-page__toolbar small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.announcements-page__toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 9px;
}

.announcements-page__content {
  position: relative;
  display: grid;
  gap: 14px;
}

.announcements-page__loading,
.announcements-page__stats-loading {
  min-height: 240px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.announcements-page__spinner {
  width: 46px;
  height: 46px;
}

.announcements-page__card {
  display: grid;
  gap: 18px;
  padding: 20px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-left: 5px solid transparent;
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.announcements-page__card.is-unread {
  border-left-color: var(--app-danger);
}

.announcements-page__card-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
  align-items: start;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.14);
}

.announcements-page__card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.announcements-page__card-meta span:not(:last-child)::after {
  content: '/';
  margin-left: 8px;
  opacity: 0.48;
}

.announcements-page__card h2 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: 1.22rem;
  font-weight: 950;
  line-height: 1.25;
}

.announcements-page__card-actions,
.announcements-page__reaction-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.announcements-page__body {
  color: var(--app-text-soft);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.7;
  word-break: break-word;
}

.announcements-page__body :deep(p),
.announcements-page__body :deep(ul),
.announcements-page__body :deep(ol) {
  margin: 0 0 12px;
}

.announcements-page__body :deep(a) {
  color: var(--app-primary);
  font-weight: 800;
}

.announcements-page__footer {
  display: grid;
  gap: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(126, 131, 153, 0.14);
}

.announcements-page__reaction {
  min-width: 64px;
}

.announcements-page__reaction.is-active {
  border-color: rgba(18, 31, 104, 0.32);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.announcements-page__comment-count {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 850;
}

.announcements-page__comments {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(126, 131, 153, 0.16);
  border-radius: 8px;
  background: var(--color-neutral-50);
}

.announcements-page__comments header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.announcements-page__comments header strong {
  color: var(--app-text);
  font-size: 0.92rem;
  font-weight: 950;
}

.announcements-page__comments header small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 800;
}

.announcements-page__comment-list,
.announcements-page__comment-thread,
.announcements-page__replies {
  display: grid;
  gap: 10px;
}

.announcements-page__replies {
  margin-left: 34px;
  padding-left: 14px;
  border-left: 2px solid rgba(126, 131, 153, 0.18);
}

.announcements-page__comment {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
}

.announcements-page__comment-avatar {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--app-primary);
  color: var(--color-white);
  font-size: 0.76rem;
  font-weight: 900;
}

.announcements-page__comment-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.announcements-page__comment-meta strong {
  color: var(--app-text);
  font-weight: 900;
}

.announcements-page__comment p {
  margin: 4px 0 0;
  color: var(--app-text-soft);
  font-size: 0.88rem;
  font-weight: 650;
  line-height: 1.5;
  white-space: pre-wrap;
}

.announcements-page__comments-empty {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 650;
}

.announcements-page__comment-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}

.announcements-page__reply-form {
  margin-left: 38px;
}

.announcements-page__form {
  width: min(680px, 82vw);
  display: grid;
  gap: 16px;
}

.announcements-page__form label {
  display: grid;
  gap: 7px;
}

.announcements-page__form label > span {
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.announcements-page__form label > small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.announcements-page__target-option {
  display: flex;
  align-items: center;
  gap: 9px;
}

.announcements-page__dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}

.announcements-page__stats {
  width: min(760px, 84vw);
  display: grid;
  gap: 16px;
}

.announcements-page__stats-heading {
  display: grid;
  gap: 5px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.16);
}

.announcements-page__stats-heading strong {
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.announcements-page__stats-heading span {
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 750;
}

.announcements-page__stats-table {
  max-height: 520px;
  overflow: auto;
  border: 1px solid rgba(126, 131, 153, 0.16);
  border-radius: 8px;
}

.announcements-page__stats-table table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
}

.announcements-page__stats-table th,
.announcements-page__stats-table td {
  padding: 10px 12px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.12);
  text-align: left;
}

.announcements-page__stats-table th {
  position: sticky;
  top: 0;
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-weight: 900;
}

@media (max-width: 900px) {
  .announcements-page__hero {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .announcements-page__toolbar,
  .announcements-page__card-header {
    grid-template-columns: 1fr;
  }

  .announcements-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .announcements-page__toolbar-actions,
  .announcements-page__card-actions,
  .announcements-page__reaction-bar {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .announcements-page__comment-form,
  .announcements-page__dialog-actions {
    grid-template-columns: 1fr;
  }

  .announcements-page__dialog-actions {
    display: grid;
  }

  .announcements-page__replies,
  .announcements-page__reply-form {
    margin-left: 0;
  }
}
</style>
