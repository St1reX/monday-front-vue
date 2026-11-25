<script setup lang="ts">
import { Archive, ArchiveRestore, Pencil, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Message from 'primevue/message'
import TodoTaskForm from './TodoTaskForm.vue'
import type { TodoTaskInput } from '@/types/todo-list/requests/todoList.request.types'
import type { TodoTask, TodoUser } from '@/types/todo-list/responses/todoList.response.types'

defineProps<{
  task: TodoTask
  users: TodoUser[]
  canWrite: boolean
  canManage: boolean
  isEditing: boolean
  isSaving: boolean
  error: string | null
}>()

const emit = defineEmits<{
  edit: []
  cancel: []
  save: [input: TodoTaskInput]
  toggleDone: []
  toggleArchive: []
  delete: []
}>()
</script>

<template>
  <li class="todo-row" :class="{ 'todo-row--done': task.isDone }" :aria-busy="isSaving">
    <TodoTaskForm
      v-if="isEditing"
      :task="task"
      :users="users"
      :can-manage-assignments="canManage"
      :is-saving="isSaving"
      :error="error"
      @submit="emit('save', $event)"
      @cancel="emit('cancel')"
    />
    <template v-else>
      <div class="todo-row__content">
        <Checkbox
          :model-value="task.isDone"
          binary
          :disabled="!canWrite || isSaving || task.isArchived"
          :aria-label="`${task.isDone ? 'Oznacz jako niezrobione' : 'Oznacz jako zrobione'}: ${task.text}`"
          @update:model-value="emit('toggleDone')"
        />
        <p class="todo-row__text">{{ task.text }}</p>
        <div class="todo-row__assignees" aria-label="Przypisane osoby">
          <span v-for="user in task.assignees" :key="user.id">{{ user.username }}</span>
        </div>
        <div v-if="canWrite" class="todo-row__actions">
          <Button
            v-if="!task.isArchived"
            type="button"
            text
            rounded
            severity="secondary"
            aria-label="Edytuj zadanie"
            title="Edytuj zadanie"
            :disabled="isSaving"
            @click="emit('edit')"
          >
            <template #icon><Pencil :size="17" /></template>
          </Button>
          <Button
            v-if="task.isDone"
            type="button"
            text
            rounded
            severity="secondary"
            :aria-label="task.isArchived ? 'Przywróć na listę' : 'Archiwizuj zadanie'"
            :title="task.isArchived ? 'Przywróć na listę' : 'Archiwizuj zadanie'"
            :disabled="isSaving"
            @click="emit('toggleArchive')"
          >
            <template #icon
              ><ArchiveRestore v-if="task.isArchived" :size="17" /><Archive v-else :size="17"
            /></template>
          </Button>
          <Button
            v-if="canManage"
            type="button"
            text
            rounded
            severity="danger"
            aria-label="Usuń zadanie"
            title="Usuń zadanie"
            :disabled="isSaving"
            @click="emit('delete')"
          >
            <template #icon><Trash2 :size="17" /></template>
          </Button>
        </div>
      </div>
      <Message v-if="error" severity="error">{{ error }}</Message>
    </template>
  </li>
</template>

<style scoped>
.todo-row {
  padding: 16px;
  display: grid;
  gap: 10px;
  border-bottom: 1px solid var(--app-border);
}
.todo-row:last-child {
  border-bottom: 0;
}
.todo-row__content {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(140px, 0.45fr) auto;
  align-items: start;
  gap: 14px;
}
.todo-row__content > :first-child {
  margin-top: 4px;
}
.todo-row__text {
  margin: 0;
  color: var(--app-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.6;
}
.todo-row--done .todo-row__text {
  text-decoration: line-through;
  color: var(--app-text-muted);
}
.todo-row__assignees,
.todo-row__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.todo-row__assignees span {
  padding: 3px 9px;
  border: 1px solid var(--app-border);
  border-radius: 16px;
  color: var(--app-text-muted);
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}
.todo-row__actions {
  justify-content: flex-end;
}
@media (max-width: 760px) {
  .todo-row__content {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .todo-row__assignees {
    grid-column: 2;
    grid-row: 2;
  }
  .todo-row__actions {
    grid-column: 3;
    grid-row: 1 / 3;
    flex-direction: column;
  }
}
</style>
