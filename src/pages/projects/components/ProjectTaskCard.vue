<script setup lang="ts">
import moment from '@/utils/formatDate'
import { MessageCircle, UserRound } from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Tag from 'primevue/tag'

import type { ProjectTask } from '@/types/projects/types/projects.response.types'
import { getStatusStyle, getStatusTone } from '../projectUtils'
import { getUserInitial } from '@/utils/stringUtils'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

defineProps<{
  task: ProjectTask
  isSelected: boolean
  unreadCount: number
}>()

const emit = defineEmits<{
  select: [task: ProjectTask]
}>()
</script>

<template>
  <button
    type="button"
    class="project-task-card"
    :class="{ 'is-selected': isSelected, 'has-unread': unreadCount > 0 }"
    @click="emit('select', task)"
  >
    <span class="project-task-card__top">
      <Tag
        :value="task.status.label"
        :severity="getStatusTone(task.status)"
        :style="getStatusStyle(task.status)"
      />
      <span v-if="unreadCount > 0" class="project-task-card__unread">{{ unreadCount }}</span>
    </span>

    <span class="project-task-card__content">
      <strong>{{ task.title }}</strong>
      <small>{{ task.description || 'Brak opisu.' }}</small>
    </span>

    <span class="project-task-card__meta">
      <span>
        <UserRound :size="15" />
        {{ task.creatorName ?? 'Użytkownik' }}
      </span>
      <span>
        <MessageCircle :size="15" />
        {{ task.comments?.length ?? 0 }}
      </span>
      <span>{{ moment(task.updatedAt).format('DD MMM YYYY, HH:mm') }}</span>
    </span>

    <span class="project-task-card__footer">
      <span class="project-task-card__updated"
        >Utworzono {{ moment(task.createdAt).format('DD MMM YYYY, HH:mm') }}</span
      >
      <span class="project-task-card__assignees">
        <Avatar
          v-for="assignee in task.assignees.slice(0, 3)"
          :key="assignee.id"
          class="project-task-card__avatar"
          :image="resolveBackendAssetUrl(assignee.avatar)"
          :label="
            resolveBackendAssetUrl(assignee.avatar) ? undefined : getUserInitial(assignee.username)
          "
          shape="square"
        />
        <span v-if="task.assignees.length > 3" class="project-task-card__more">
          +{{ task.assignees.length - 3 }}
        </span>
      </span>
    </span>
  </button>
</template>

<style scoped>
.project-task-card {
  width: 100%;
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-left: 4px solid transparent;
  border-radius: 8px;
  background: var(--color-white);
  color: var(--app-text);
  cursor: pointer;
  text-align: left;
  box-shadow: 0 12px 30px rgba(18, 31, 104, 0.06);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.project-task-card:hover,
.project-task-card.is-selected {
  transform: translateY(-2px);
  border-color: rgba(18, 31, 104, 0.2);
  box-shadow: 0 18px 40px rgba(18, 31, 104, 0.12);
}

.project-task-card.has-unread {
  border-left-color: var(--app-danger);
}

.project-task-card__top,
.project-task-card__meta,
.project-task-card__footer,
.project-task-card__assignees {
  display: flex;
  align-items: center;
}

.project-task-card__top,
.project-task-card__footer {
  justify-content: space-between;
  gap: 12px;
}

.project-task-card__unread,
.project-task-card__more {
  min-width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: var(--color-danger-50);
  color: var(--app-danger-strong);
  font-size: 0.72rem;
  font-weight: 950;
}

.project-task-card__content {
  min-width: 0;
  display: grid;
  gap: 6px;
}

.project-task-card__content strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
  line-height: 1.24;
}

.project-task-card__content small {
  display: -webkit-box;
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 650;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.project-task-card__meta {
  flex-wrap: wrap;
  gap: 10px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.project-task-card__meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-task-card__updated {
  overflow: hidden;
  color: var(--app-text-soft);
  font-size: 0.8rem;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-task-card__assignees {
  flex: 0 0 auto;
}

.project-task-card__avatar {
  width: 26px;
  height: 26px;
  margin-left: -5px;
  border: 2px solid var(--color-white);
  border-radius: 7px;
  background: var(--app-primary);
  color: var(--color-white);
  font-size: 0.7rem;
  font-weight: 900;
}

.project-task-card__avatar:first-child {
  margin-left: 0;
}
</style>
