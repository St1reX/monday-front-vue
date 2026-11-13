<script setup lang="ts">
import { computed } from 'vue'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import { Check, MessageCircle, Pencil, Trash2, Users } from '@lucide/vue'
import Button from 'primevue/button'
import Tag from 'primevue/tag'

import {
  announcementReactionOptions,
  defaultAnnouncementReactionCounts,
} from '@/constants/announcements/announcements.const'
import type {
  Announcement,
  AnnouncementReaction,
  AnnouncementReactionCounts,
} from '@/types/announcements/responses/announcements.response.types'
import { sanitizeAnnouncementContent } from '../utils/announcementUtils.ts'
import AnnouncementComments from './AnnouncementComments.vue'

const props = defineProps<{
  announcement: Announcement
  canManage: boolean
  isDeleting: boolean
  pendingReadIds: number[]
  pendingReactionIds: number[]
  pendingCommentIds: number[]
}>()

const emit = defineEmits<{
  stats: [announcement: Announcement]
  edit: [announcement: Announcement]
  delete: [announcement: Announcement]
  read: [announcement: Announcement]
  reaction: [announcement: Announcement, reaction: AnnouncementReaction]
  comment: [announcement: Announcement, parentCommentId?: number, value?: string]
}>()

const targetLabel = computed(() => {
  if (props.announcement.isForAll) {
    return 'Wszyscy'
  }

  const visibleTargets = props.announcement.targetUsers.slice(0, 3).map((target) => target.username)
  const hiddenTargetsCount = props.announcement.targetUsers.length - visibleTargets.length

  return hiddenTargetsCount > 0
    ? `${visibleTargets.join(', ')} +${hiddenTargetsCount}`
    : visibleTargets.join(', ')
})

function getReactionCounts(): AnnouncementReactionCounts {
  return props.announcement.reactions ?? defaultAnnouncementReactionCounts
}

function isPending(list: number[], id: number): boolean {
  return list.includes(id)
}

function forwardCommentSubmit(
  announcement: Announcement,
  parentCommentId?: number,
  value?: string,
): void {
  emit('comment', announcement, parentCommentId, value)
}
</script>

<template>
  <article class="announcement-card" :class="{ 'is-unread': announcement.isRead === false }">
    <header class="announcement-card__header">
      <div>
        <div class="announcement-card__meta">
          <span>{{ formatLocalizedDate(announcement.createdAt, 'DD MMM YYYY, HH:mm') }}</span>
          <span>{{ announcement.creatorName ?? 'System' }}</span>
          <span>{{ targetLabel }}</span>
        </div>
        <h2>
          {{ announcement.title }}
          <Tag v-if="announcement.isRead === false" value="Nowe" severity="danger" />
        </h2>
      </div>

      <div v-if="canManage" class="announcement-card__actions">
        <Button
          type="button"
          aria-label="Statystyki"
          title="Statystyki"
          text
          @click="emit('stats', announcement)"
        >
          <Users :size="17" />
        </Button>
        <Button
          type="button"
          aria-label="Edytuj"
          title="Edytuj"
          text
          @click="emit('edit', announcement)"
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
          @click="emit('delete', announcement)"
        >
          <Trash2 :size="17" />
        </Button>
      </div>
    </header>

    <div
      class="announcement-card__body"
      v-html="sanitizeAnnouncementContent(announcement.content)"
    />

    <footer class="announcement-card__footer">
      <div class="announcement-card__interaction-bar">
        <div class="announcement-card__reactions" aria-label="Reakcje">
          <Button
            v-for="reaction in announcementReactionOptions"
            :key="reaction.key"
            type="button"
            class="announcement-card__reaction"
            :class="{ 'is-active': announcement.userReaction === reaction.key }"
            severity="secondary"
            outlined
            :disabled="isPending(pendingReactionIds, announcement.id)"
            :aria-label="reaction.label"
            :title="reaction.label"
            @click="emit('reaction', announcement, reaction.key)"
          >
            <span class="announcement-card__reaction-symbol" aria-hidden="true">{{
              reaction.symbol
            }}</span>
            <strong>{{ getReactionCounts()[reaction.key] }}</strong>
          </Button>
        </div>

        <span class="announcement-card__comment-count">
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
          @click="emit('read', announcement)"
        >
          <template #icon>
            <Check :size="17" />
          </template>
        </Button>
      </div>

      <AnnouncementComments
        :announcement="announcement"
        :pending-comment-ids="pendingCommentIds"
        @submit="forwardCommentSubmit"
      />
    </footer>
  </article>
</template>

<style scoped>
.announcement-card {
  display: grid;
  gap: 18px;
  padding: 20px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-left: 5px solid transparent;
  border-radius: var(--app-radius-md);
  background: var(--color-white);
  box-shadow: var(--app-shadow-md);
}

.announcement-card.is-unread {
  border-left-color: var(--app-danger);
}

.announcement-card__header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
  align-items: start;
  padding-bottom: 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
}

.announcement-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.announcement-card__meta span:not(:last-child)::after {
  content: '/';
  margin-left: 8px;
  opacity: var(--app-opacity-subtle);
}

.announcement-card h2 {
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

.announcement-card__actions,
.announcement-card__interaction-bar,
.announcement-card__reactions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.announcement-card__actions,
.announcement-card__interaction-bar {
  justify-content: flex-end;
}

.announcement-card__body {
  color: var(--app-text-soft);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.7;
  word-break: break-word;
}

.announcement-card__body :deep(p),
.announcement-card__body :deep(ul),
.announcement-card__body :deep(ol) {
  margin: 0 0 12px;
}

.announcement-card__body :deep(a) {
  color: var(--app-primary);
  font-weight: 800;
}

.announcement-card__footer {
  display: grid;
  gap: 14px;
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
}

.announcement-card__interaction-bar {
  align-items: center;
}

.announcement-card__reactions {
  margin-right: auto;
}

.announcement-card__reaction {
  min-width: 68px;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background 0.18s ease,
    color 0.18s ease;
}

.announcement-card__reaction :deep(.p-button-label) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.announcement-card__reaction:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--color-primary-900) 26%, transparent);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.announcement-card__reaction.is-active {
  border-color: color-mix(in srgb, var(--color-danger-500) 26%, transparent);
  background: var(--color-danger-50);
  color: var(--app-danger-strong);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-danger-500) 8%, transparent);
}

.announcement-card__reaction-symbol {
  font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif;
  font-size: 1rem;
  line-height: 1;
}

.announcement-card__comment-count {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 850;
}

@media (max-width: 900px) {
  .announcement-card__header {
    grid-template-columns: 1fr;
  }

  .announcement-card__actions,
  .announcement-card__interaction-bar {
    justify-content: flex-start;
  }
}
</style>
