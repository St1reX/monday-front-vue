<script setup lang="ts">
import { Archive, ClipboardList, ListTodo, RefreshCw, Search } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import TodoTaskForm from './components/TodoTaskForm.vue'
import TodoTaskRow from './components/TodoTaskRow.vue'
import { useTodoListPage } from './composables/useTodoListPage'

const {
  canWrite,
  canManageTask,
  tasks,
  users,
  showArchive,
  search,
  filteredTasks,
  doneCount,
  editingTaskId,
  taskErrors,
  createError,
  loadError,
  isCreating,
  createFormKey,
  pendingTaskIds,
  isLoading,
  isLoadingVisible,
  loadPage,
  startEditing,
  createTask,
  saveTask,
  patchTask,
  confirmDeleteTask,
} = useTodoListPage()
</script>

<template>
  <main class="todo-page">
    <AppPageHeader
      eyebrow="Do zrobienia"
      title="Lista zadań"
      description="Zapisz zadanie, przypisz osoby i odhacz, gdy będzie gotowe."
      :icon="ListTodo"
    />

    <section
      v-if="canWrite && !showArchive"
      class="todo-page__panel"
      aria-label="Dodawanie zadania"
    >
      <TodoTaskForm
        :key="createFormKey"
        :users="users"
        :can-manage-assignments="true"
        :is-saving="isCreating"
        :is-disabled="isLoading"
        :error="createError"
        @submit="createTask"
      />
    </section>

    <section class="todo-page__panel todo-page__toolbar" aria-label="Widok i wyszukiwanie zadań">
      <div class="todo-page__tabs" role="group" aria-label="Wybierz listę">
        <Button
          type="button"
          label="Lista"
          :outlined="showArchive"
          :aria-pressed="!showArchive"
          :disabled="isCreating || pendingTaskIds.size > 0"
          @click="showArchive = false"
        >
          <template #icon><ClipboardList :size="17" /></template>
        </Button>
        <Button
          type="button"
          label="Archiwum"
          :outlined="!showArchive"
          :aria-pressed="showArchive"
          :disabled="isCreating || pendingTaskIds.size > 0"
          @click="showArchive = true"
        >
          <template #icon><Archive :size="17" /></template>
        </Button>
      </div>
      <label class="todo-page__search">
        <Search :size="18" aria-hidden="true" />
        <InputText
          v-model="search"
          aria-label="Szukaj zadań"
          placeholder="Szukaj po treści lub osobie"
          fluid
        />
      </label>
      <Button
        type="button"
        text
        severity="secondary"
        aria-label="Odśwież listę"
        title="Odśwież listę"
        :disabled="isLoading || isCreating || pendingTaskIds.size > 0 || editingTaskId !== null"
        @click="loadPage"
      >
        <template #icon><RefreshCw :size="18" /></template>
      </Button>
    </section>

    <section
      class="todo-page__panel todo-page__list"
      :aria-label="showArchive ? 'Archiwum zadań' : 'Zadania'"
      :aria-busy="isLoading"
    >
      <header class="todo-page__list-header">
        <h2>{{ showArchive ? 'Archiwum' : 'Zadania' }}</h2>
        <span v-if="!isLoading && !loadError">
          {{
            showArchive ? `${tasks.length} w archiwum` : `${doneCount} z ${tasks.length} zrobionych`
          }}
        </span>
      </header>
      <div v-if="isLoadingVisible" class="todo-page__loading">
        <ProgressSpinner :stroke-width="4" aria-label="Ładowanie zadań" />
      </div>
      <Message v-else-if="loadError" severity="error">{{ loadError }}</Message>
      <p v-else-if="!isLoading && !filteredTasks.length" class="todo-page__empty">
        {{
          search.trim()
            ? 'Brak zadań pasujących do wyszukiwania.'
            : showArchive
              ? 'Archiwum jest puste.'
              : 'Lista jest pusta. Dodaj pierwsze zadanie.'
        }}
      </p>
      <ul v-else class="todo-page__rows">
        <TodoTaskRow
          v-for="task in filteredTasks"
          :key="task.id"
          :task="task"
          :users="users"
          :can-write="canWrite"
          :can-manage="canManageTask(task)"
          :is-editing="editingTaskId === task.id"
          :is-saving="pendingTaskIds.has(task.id)"
          :error="taskErrors[task.id] ?? null"
          @edit="startEditing(task)"
          @cancel="editingTaskId = null"
          @save="saveTask(task, $event)"
          @toggle-done="patchTask(task, { isDone: !task.isDone })"
          @toggle-archive="patchTask(task, { isArchived: !task.isArchived })"
          @delete="confirmDeleteTask(task)"
        />
      </ul>
    </section>
  </main>
</template>

<style scoped>
.todo-page {
  display: grid;
  gap: 20px;
}
.todo-page__panel {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-md);
}
.todo-page__toolbar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
}
.todo-page__tabs {
  display: flex;
  gap: 8px;
}
.todo-page__search {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--app-text-muted);
}
.todo-page__list {
  padding: 0;
  overflow: hidden;
}
.todo-page__list-header {
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  border-bottom: 1px solid var(--app-border);
}
.todo-page__list-header h2 {
  margin: 0;
  font-size: 1rem;
}
.todo-page__list-header span {
  color: var(--app-text-muted);
  font-size: 0.85rem;
}
.todo-page__rows {
  list-style: none;
  padding: 0;
  margin: 0;
}
.todo-page__loading {
  display: grid;
  place-items: center;
  min-height: 180px;
}
.todo-page__empty {
  margin: 0;
  padding: 32px 16px;
  color: var(--app-text-muted);
  text-align: center;
}
@media (max-width: 700px) {
  .todo-page__toolbar {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .todo-page__tabs {
    grid-column: 1 / -1;
  }
}
</style>
