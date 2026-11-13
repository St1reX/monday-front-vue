<script setup lang="ts">
import { Inbox } from '@lucide/vue'

import { projectStatusFilterAll } from '@/constants/projects/projects.const'
import type { ProjectStatus, Project } from '@/types/projects/responses/projects.response.types'

const props = defineProps<{
  statuses: ProjectStatus[]
  projects: Project[]
  selectedStatus: string
  unreadCounts: Record<string, number>
}>()

const emit = defineEmits<{
  select: [status: string]
}>()

function getStatusCount(status: string): number {
  return props.projects.filter((project) => project.status.code === status).length
}

function getStatusUnread(status: string): number {
  return props.projects
    .filter((project) => project.status.code === status)
    .reduce((sum, project) => sum + (props.unreadCounts[project.id] ?? 0), 0)
}

function getTotalUnread(): number {
  return Object.values(props.unreadCounts).reduce((sum, count) => sum + count, 0)
}
</script>

<template>
  <aside class="project-status-sidebar">
    <button
      type="button"
      class="project-status-sidebar__item"
      :class="{
        'is-active': selectedStatus === projectStatusFilterAll,
        'has-unread': getTotalUnread() > 0,
      }"
      @click="emit('select', projectStatusFilterAll)"
    >
      <span class="project-status-sidebar__label">
        <Inbox :size="17" />
        Wszystkie
      </span>
      <span class="project-status-sidebar__count">{{ projects.length }}</span>
    </button>

    <button
      v-for="status in statuses"
      :key="status.code"
      type="button"
      class="project-status-sidebar__item"
      :class="{
        'is-active': selectedStatus === status.code,
        'has-unread': getStatusUnread(status.code) > 0,
      }"
      @click="emit('select', status.code)"
    >
      <span class="project-status-sidebar__label">
        <span
          class="project-status-sidebar__dot"
          :style="{ background: status.color || undefined }"
        />
        {{ status.label }}
      </span>
      <span class="project-status-sidebar__count">{{ getStatusCount(status.code) }}</span>
    </button>
  </aside>
</template>

<style scoped>
.project-status-sidebar {
  display: grid;
  align-content: start;
  gap: 8px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
  box-shadow: var(--app-shadow-md);
}

.project-status-sidebar__item {
  min-height: 42px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-md);
  background: transparent;
  color: var(--app-text-soft);
  cursor: pointer;
  font-weight: 800;
  text-align: left;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.project-status-sidebar__item:hover,
.project-status-sidebar__item.is-active {
  border-color: color-mix(in srgb, var(--color-primary-900) 18%, transparent);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.project-status-sidebar__item:hover {
  transform: translateX(2px);
}

.project-status-sidebar__item.has-unread:not(.is-active) {
  border-left-color: var(--app-danger);
}

.project-status-sidebar__label {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-status-sidebar__dot {
  width: 10px;
  height: 10px;
  flex: 0 0 auto;
  border-radius: var(--app-radius-pill);
  background: var(--color-neutral-400);
}

.project-status-sidebar__count {
  min-width: 28px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius-pill);
  background: var(--color-neutral-100);
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 950;
}
</style>
