<script setup lang="ts">
import { formatLocalizedDate } from '@/utils/date/formatDate'
import { MessageCircle, UserRound } from '@lucide/vue'
import Tag from 'primevue/tag'

import AppImage from '@/components/common/AppImage.vue'
import type { Project } from '@/types/projects/responses/projects.response.types'
import { getAcronym } from '@/utils/formatting/stringUtils'
import { getStatusStyle, getStatusTone } from '../projectUtils'

defineProps<{
  project: Project
  isSelected: boolean
  unreadCount: number
}>()

const emit = defineEmits<{
  select: [project: Project]
}>()
</script>

<template>
  <button
    type="button"
    class="project-card"
    :class="{ 'is-selected': isSelected, 'has-unread': unreadCount > 0 }"
    @click="emit('select', project)"
  >
    <span class="project-card__top">
      <Tag
        :value="project.status.label"
        :severity="getStatusTone(project.status)"
        :style="getStatusStyle(project.status)"
      />
      <span v-if="unreadCount > 0" class="project-card__unread">{{ unreadCount }}</span>
    </span>

    <span class="project-card__content">
      <strong>{{ project.title }}</strong>
      <small>{{ project.description || 'Brak opisu.' }}</small>
    </span>

    <span class="project-card__meta">
      <span>
        <UserRound :size="15" />
        {{ project.creatorName ?? 'Użytkownik' }}
      </span>
      <span>
        <MessageCircle :size="15" />
        {{ project.comments?.length ?? 0 }}
      </span>
      <span>{{ formatLocalizedDate(project.updatedAt, 'DD MMM YYYY, HH:mm') }}</span>
    </span>

    <span class="project-card__footer">
      <span class="project-card__updated"
        >Utworzono {{ formatLocalizedDate(project.createdAt, 'DD MMM YYYY, HH:mm') }}</span
      >
      <span class="project-card__assignees">
        <AppImage
          v-for="assignee in project.assignees.slice(0, 3)"
          :key="assignee.id"
          class="project-card__avatar"
          :image-path="assignee.avatar"
          :alt="`Zdjęcie profilowe: ${assignee.username ?? 'Użytkownik'}`"
          :fallback-text="getAcronym(assignee.username)"
          fit="cover"
        />
        <span v-if="project.assignees.length > 3" class="project-card__more">
          +{{ project.assignees.length - 3 }}
        </span>
      </span>
    </span>
  </button>
</template>

<style scoped>
.project-card {
  width: 100%;
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-left: 4px solid transparent;
  border-radius: var(--app-radius-md);
  background: var(--color-white);
  color: var(--app-text);
  cursor: pointer;
  text-align: left;
  box-shadow: 0 12px 30px color-mix(in srgb, var(--color-primary-900) 6%, transparent);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.project-card:hover,
.project-card.is-selected {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--color-primary-900) 20%, transparent);
  box-shadow: 0 18px 40px color-mix(in srgb, var(--color-primary-900) 12%, transparent);
}

.project-card.has-unread {
  border-left-color: var(--app-danger);
}

.project-card__top,
.project-card__meta,
.project-card__footer,
.project-card__assignees {
  display: flex;
  align-items: center;
}

.project-card__top,
.project-card__footer {
  justify-content: space-between;
  gap: 12px;
}

.project-card__unread,
.project-card__more {
  min-width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  border-radius: var(--app-radius-pill);
  background: var(--color-danger-50);
  color: var(--app-danger-strong);
  font-size: 0.72rem;
  font-weight: 950;
}

.project-card__content {
  min-width: 0;
  display: grid;
  gap: 6px;
}

.project-card__content strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
  line-height: 1.24;
  overflow-wrap: anywhere;
}

.project-card__content small {
  display: -webkit-box;
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 650;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}

.project-card__meta {
  flex-wrap: wrap;
  gap: 10px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.project-card__meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-card__updated {
  overflow: hidden;
  color: var(--app-text-soft);
  font-size: 0.8rem;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-card__assignees {
  flex: 0 0 auto;
}

.project-card__avatar {
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  margin-left: -5px;
  border: 2px solid var(--color-white);
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}

.project-card__avatar:first-child {
  margin-left: 0;
}
</style>
