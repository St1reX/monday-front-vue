<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { BellRing, Check, CheckCheck, Plus, Users, X } from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { ApiError } from '@/api/errors'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels } from '@/constants/accessLevels'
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
  AnnouncementReactionCounts,
  AnnouncementStats,
  AnnouncementTarget,
} from '@/types/announcements/types/announcements.response.types'
import type { AnnouncementFormValues } from '@/types/announcements/types/announcements.view.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import { getPlainTextFromHtml, sanitizeAnnouncementContent } from './announcementContent'
import AnnouncementCard from './components/AnnouncementCard.vue'
import AnnouncementEditor from './components/AnnouncementEditor.vue'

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
    reactions: announcement.reactions ?? { ...emptyReactionCounts },
    userReaction: announcement.userReaction ?? null,
    comments: announcement.comments ?? [],
    commentsCount: announcement.commentsCount ?? announcement.comments?.length ?? 0,
  }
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

function getUserInitial(username: string | null | undefined): string {
  return username?.charAt(0).toUpperCase() ?? '?'
}

function getTargetAvatar(target: AnnouncementTarget): string | undefined {
  return resolveBackendAssetUrl(target.avatar) || undefined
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

      <AnnouncementCard
        v-for="announcement in announcements"
        v-else
        :key="announcement.id"
        :announcement="announcement"
        :can-manage="canManageAnnouncements"
        :is-deleting="isDeleting"
        :pending-read-ids="pendingReadIds"
        :pending-reaction-ids="pendingReactionIds"
        :pending-comment-ids="pendingCommentIds"
        @stats="openStatsDialog"
        @edit="openEditDialog"
        @delete="confirmDeleteAnnouncement"
        @read="markAsRead"
        @reaction="toggleReaction"
        @comment="submitComment"
      />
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
          <AnnouncementEditor v-model="form.content" />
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
                <th>Status</th>
                <th>Data odczytu</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in stats" :key="item.username">
                <td>{{ item.username }}</td>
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

        <Message v-else severity="info">Brak danych o odbiorcach tego ogłoszenia.</Message>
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

.announcements-page__form {
  width: min(760px, 82vw);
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

  .announcements-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .announcements-page__toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .announcements-page__dialog-actions {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
