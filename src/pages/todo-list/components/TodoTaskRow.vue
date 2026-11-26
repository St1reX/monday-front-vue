<script setup lang="ts">
import { computed, ref } from 'vue'
import { Archive, ArchiveRestore, Ellipsis, Pencil, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import AppImage from '@/components/common/AppImage.vue'
import { TODO_PRIORITIES } from '@/constants/todo-list/todoPriority'
import type { TodoTask } from '@/types/todo-list/responses/todoList.response.types'
import { getInitial } from '@/utils/formatting/stringUtils'
import { getDepartmentColor } from '@/utils/styles/departmentColor'
import TodoPriorityLabel from './TodoPriorityLabel.vue'

const props = defineProps<{
  task: TodoTask
  canWrite: boolean
  canManage: boolean
  isSaving: boolean
}>()

const emit = defineEmits<{
  edit: []
  toggleDone: []
  toggleArchive: []
  delete: []
}>()

const maxVisibleAssignees = 3
const actionsMenu = ref<InstanceType<typeof Menu> | null>(null)
const visibleAssignees = computed(() => props.task.assignees.slice(0, maxVisibleAssignees))
const remainingAssignees = computed(() => props.task.assignees.slice(maxVisibleAssignees))
const maxVisibleDepartments = 2
const visibleDepartments = computed(() => props.task.departments.slice(0, maxVisibleDepartments))
const remainingDepartments = computed(() => props.task.departments.slice(maxVisibleDepartments))
const menuItems = computed<MenuItem[]>(() => [
  {
    label: 'Edytuj zadanie',
    icon: Pencil,
    visible: !props.task.isArchived,
    disabled: props.isSaving,
    command: () => emit('edit'),
  },
  {
    label: props.task.isArchived ? 'Przywróć na listę' : 'Archiwizuj zadanie',
    icon: props.task.isArchived ? ArchiveRestore : Archive,
    visible: props.task.isDone,
    disabled: props.isSaving,
    command: () => emit('toggleArchive'),
  },
  {
    label: 'Usuń zadanie',
    icon: Trash2,
    visible: props.canManage,
    disabled: props.isSaving,
    command: () => emit('delete'),
  },
])
const hasActions = computed(() => props.canWrite && menuItems.value.some((item) => item.visible))
</script>

<template>
  <li
    class="todo-row"
    :class="{ 'todo-row--done': task.isDone }"
    :style="{ '--todo-priority-color': TODO_PRIORITIES[task.priority].color }"
    :aria-busy="isSaving"
  >
    <Checkbox
      :model-value="task.isDone"
      binary
      :disabled="!canWrite || isSaving || task.isArchived"
      :aria-label="`${task.isDone ? 'Oznacz jako niezrobione' : 'Oznacz jako zrobione'}: ${task.text}`"
      @update:model-value="emit('toggleDone')"
    />

    <p class="todo-row__text" :title="task.text">{{ task.text }}</p>

    <div class="todo-row__priority" aria-label="Priorytet">
      <TodoPriorityLabel :priority="task.priority" />
    </div>

    <div
      v-if="task.departments.length"
      class="todo-row__departments"
      role="group"
      aria-label="Przypisane działy"
    >
      <span
        v-for="department in visibleDepartments"
        :key="department.id"
        class="todo-row__department"
        :style="{ '--department-color': getDepartmentColor(department.color) }"
        :title="department.name"
        :aria-label="department.name"
        >{{ department.shortcut || department.name }}</span
      >
      <span
        v-if="remainingDepartments.length"
        class="todo-row__more"
        :title="remainingDepartments.map((department) => department.name).join(', ')"
        :aria-label="`Pozostałe działy: ${remainingDepartments.map((department) => department.name).join(', ')}`"
        >+{{ remainingDepartments.length }} więcej</span
      >
    </div>
    <div v-else class="todo-row__assignees" role="group" aria-label="Przypisane osoby">
      <div class="todo-row__avatars">
        <AppImage
          v-for="user in visibleAssignees"
          :key="user.id"
          class="todo-row__avatar"
          :source="user.avatar"
          :alt="user.username"
          :title="user.username"
          :fallback-text="getInitial(user.username)"
          fit="cover"
        />
      </div>
      <span
        v-if="remainingAssignees.length"
        class="todo-row__more"
        :title="remainingAssignees.map((user) => user.username).join(', ')"
        :aria-label="`Pozostałe przypisane osoby: ${remainingAssignees.map((user) => user.username).join(', ')}`"
      >
        +{{ remainingAssignees.length }} więcej
      </span>
    </div>

    <div class="todo-row__actions">
      <Button
        v-if="hasActions"
        type="button"
        text
        rounded
        severity="secondary"
        aria-label="Opcje zadania"
        title="Opcje zadania"
        aria-haspopup="menu"
        :aria-controls="`todo-task-menu-${task.id}`"
        :disabled="isSaving"
        @click="actionsMenu?.toggle($event)"
      >
        <template #icon><Ellipsis :size="18" /></template>
      </Button>
      <Menu
        v-if="hasActions"
        :id="`todo-task-menu-${task.id}`"
        ref="actionsMenu"
        :model="menuItems"
        popup
      >
        <template #item="{ item, props: itemProps }">
          <a
            v-bind="itemProps.action"
            class="todo-row-menu__item"
            :class="{ 'todo-row-menu__item--danger': item.icon === Trash2 }"
          >
            <component :is="item.icon" :size="16" aria-hidden="true" />
            <span>{{ item.label }}</span>
          </a>
        </template>
      </Menu>
    </div>
  </li>
</template>

<style scoped>
.todo-row {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) 136px 180px 32px;
  align-items: center;
  gap: 16px;
  min-width: 640px;
  min-height: 68px;
  padding: 12px 18px;
  border: 1px solid color-mix(in srgb, var(--todo-priority-color) 32%, var(--app-border));
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--todo-priority-color) 7%, var(--app-surface));
  box-shadow: var(--app-shadow-sm);
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease;
}
.todo-row:hover,
.todo-row:focus-within {
  border-color: color-mix(in srgb, var(--todo-priority-color) 65%, var(--app-border));
  box-shadow: var(--app-shadow-md);
}
.todo-row__text {
  min-width: 0;
  margin: 0;
  color: var(--app-text);
  font-size: 0.88rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  tab-size: 4;
}
.todo-row__priority {
  display: flex;
  justify-content: flex-end;
  min-width: 0;
}
.todo-row__assignees {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}
.todo-row__departments {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
}
.todo-row__department {
  flex: 0 1 64px;
  min-width: 0;
  overflow: hidden;
  padding: 5px 7px;
  border: 1px solid color-mix(in srgb, var(--department-color) 35%, var(--app-border));
  border-radius: var(--app-radius-sm);
  background: color-mix(in srgb, var(--department-color) 10%, var(--app-surface));
  color: var(--app-text);
  font-size: 0.7rem;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.todo-row__departments .todo-row__more {
  flex-shrink: 0;
}
.todo-row__avatars {
  display: flex;
  flex: 0 0 auto;
  padding-left: 8px;
}
.todo-row__avatar {
  width: 32px;
  height: 32px;
  margin-left: -8px;
  border: 2px solid var(--app-surface);
  border-radius: 50%;
  object-fit: cover;
  --app-image-fallback-background: var(--app-primary-bg);
  --app-image-fallback-color: var(--app-primary);
}
.todo-row__more {
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.todo-row__actions {
  width: 32px;
}
.todo-row__actions :deep(.p-button) {
  width: 32px;
  height: 32px;
  padding: 0;
}
.todo-row--done {
  border-color: var(--app-border);
  background: color-mix(in srgb, var(--todo-priority-color) 4%, var(--app-surface-muted));
  box-shadow: none;
}
.todo-row--done .todo-row__text {
  color: var(--app-text-muted);
  text-decoration: line-through;
}
.todo-row-menu__item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.todo-row-menu__item--danger {
  color: var(--app-danger);
}
@media (prefers-reduced-motion: reduce) {
  .todo-row {
    transition: none;
  }
}
</style>
