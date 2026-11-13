<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import { MessageCircle, Send } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

import type {
  Announcement,
  AnnouncementComment,
} from '@/types/announcements/responses/announcements.response.types'
import AppImage from '@/components/common/AppImage.vue'
import { getInitial } from '@/utils/formatting/stringUtils'

const props = defineProps<{
  announcement: Announcement
  pendingCommentIds: number[]
}>()

const emit = defineEmits<{
  submit: [announcement: Announcement, parentCommentId?: number, value?: string]
}>()

const rootCommentForms = reactive<Record<number, string>>({})
const replyCommentForms = reactive<Record<number, string>>({})
const openReplyForms = ref<number[]>([])

const rootComments = computed(() =>
  (props.announcement.comments ?? []).filter((comment) => comment.parentCommentId === null),
)

function repliesFor(parentCommentId: number): AnnouncementComment[] {
  return (props.announcement.comments ?? []).filter(
    (comment) => comment.parentCommentId === parentCommentId,
  )
}

function isPending(id: number): boolean {
  return props.pendingCommentIds.includes(id)
}

function toggleReplyForm(commentId: number): void {
  openReplyForms.value = openReplyForms.value.includes(commentId)
    ? openReplyForms.value.filter((id) => id !== commentId)
    : [...openReplyForms.value, commentId]
}

function submitRootComment(): void {
  const value = rootCommentForms[props.announcement.id]
  emit('submit', props.announcement, undefined, value)

  if (value?.trim()) {
    rootCommentForms[props.announcement.id] = ''
  }
}

function submitReply(commentId: number): void {
  const value = replyCommentForms[commentId]
  emit('submit', props.announcement, commentId, value)

  if (value?.trim()) {
    replyCommentForms[commentId] = ''
    openReplyForms.value = openReplyForms.value.filter((id) => id !== commentId)
  }
}
</script>

<template>
  <section class="announcement-comments">
    <header class="announcement-comments__header">
      <span>
        <MessageCircle :size="17" />
        <strong>Komentarze</strong>
      </span>
      <small>{{ announcement.commentsCount ?? announcement.comments?.length ?? 0 }}</small>
    </header>

    <div v-if="rootComments.length" class="announcement-comments__list">
      <article
        v-for="comment in rootComments"
        :key="comment.id"
        class="announcement-comments__thread"
      >
        <div class="announcement-comments__item">
          <AppImage
            class="announcement-comments__avatar"
            alt="Zdjęcie profilowe autora komentarza"
            :fallback-text="getInitial(comment.username)"
            fit="cover"
          />
          <div class="announcement-comments__bubble">
            <div class="announcement-comments__meta">
              <strong>{{ comment.username ?? 'Użytkownik' }}</strong>
              <span>{{ formatLocalizedDate(comment.createdAt, 'DD MMM YYYY, HH:mm') }}</span>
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
          class="announcement-comments__form announcement-comments__reply-form"
          @submit.prevent="submitReply(comment.id)"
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
            :loading="isPending(comment.id)"
          >
            <Send :size="16" />
          </Button>
        </form>

        <div v-if="repliesFor(comment.id).length" class="announcement-comments__replies">
          <div
            v-for="reply in repliesFor(comment.id)"
            :key="reply.id"
            class="announcement-comments__item"
          >
            <AppImage
              class="announcement-comments__avatar"
              alt="Zdjęcie profilowe autora odpowiedzi"
              :fallback-text="getInitial(reply.username)"
              fit="cover"
            />
            <div class="announcement-comments__bubble is-reply">
              <div class="announcement-comments__meta">
                <strong>{{ reply.username ?? 'Użytkownik' }}</strong>
                <span>{{ formatLocalizedDate(reply.createdAt, 'DD MMM YYYY, HH:mm') }}</span>
              </div>
              <p>{{ reply.comment }}</p>
            </div>
          </div>
        </div>
      </article>
    </div>

    <p v-else class="announcement-comments__empty">Nie ma jeszcze komentarzy.</p>

    <form class="announcement-comments__form" @submit.prevent="submitRootComment">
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
        :loading="isPending(announcement.id)"
      >
        <Send :size="16" />
      </Button>
    </form>
  </section>
</template>

<style scoped>
.announcement-comments {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: linear-gradient(180deg, var(--color-neutral-50), color-mix(in srgb, var(--color-white) 78%, transparent));
}

.announcement-comments__header,
.announcement-comments__header span {
  display: flex;
  align-items: center;
}

.announcement-comments__header {
  justify-content: space-between;
  gap: 12px;
}

.announcement-comments__header span {
  gap: 7px;
  color: var(--app-text);
}

.announcement-comments__header strong {
  font-size: 0.92rem;
  font-weight: 950;
}

.announcement-comments__header small {
  min-width: 28px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  border-radius: var(--app-radius-pill);
  background: var(--color-white);
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
}

.announcement-comments__list,
.announcement-comments__thread,
.announcement-comments__replies {
  display: grid;
  gap: 10px;
}

.announcement-comments__item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}

.announcement-comments__avatar {
  width: 30px;
  height: 30px;
  border-radius: var(--app-radius-sm);
  background: var(--app-primary);
  color: var(--color-white);
  font-size: 0.76rem;
  font-weight: 900;
}

.announcement-comments__bubble {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
}

.announcement-comments__bubble.is-reply {
  background: color-mix(in srgb, var(--color-white) 72%, transparent);
}

.announcement-comments__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.announcement-comments__meta strong {
  color: var(--app-text);
  font-weight: 900;
}

.announcement-comments__bubble p {
  margin: 5px 0 0;
  color: var(--app-text-soft);
  font-size: 0.88rem;
  font-weight: 650;
  line-height: 1.5;
  white-space: pre-wrap;
}

.announcement-comments__bubble :deep(.p-button) {
  margin-top: 4px;
  padding-left: 0;
  padding-right: 0;
}

.announcement-comments__replies {
  margin-left: 40px;
  padding-left: 14px;
  border-left: 2px solid color-mix(in srgb, var(--color-primary-900) 14%, transparent);
}

.announcement-comments__empty {
  margin: 0;
  padding: 12px;
  border: 1px dashed color-mix(in srgb, var(--color-neutral-500) 24%, transparent);
  border-radius: var(--app-radius-md);
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
  text-align: center;
}

.announcement-comments__form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}

.announcement-comments__reply-form {
  margin-left: 40px;
}

@media (max-width: 560px) {
  .announcement-comments__replies,
  .announcement-comments__reply-form {
    margin-left: 0;
  }
}
</style>
