<script setup lang="ts">
import {
  Circle,
  ClipboardList,
  FilterX,
  ListTodo,
  Plus,
  RefreshCw,
  Search,
  UserRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import AppFilterBar from '@/components/layout/AppFilterBar.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import TodoTaskDialog from './components/TodoTaskDialog.vue'
import TodoTaskRow from './components/TodoTaskRow.vue'
import { useTodoListPage } from './composables/useTodoListPage'

const {
  canWrite,
  canManageTask,
  canManageAssignments,
  tasks,
  users,
  showArchive,
  search,
  filteredTasks,
  doneCount,
  assignedToMeCount,
  taskDialogVisible,
  editedTask,
  formError,
  loadError,
  isSavingTask,
  pendingTaskIds,
  isLoading,
  isLoadingVisible,
  loadPage,
  openCreateDialog,
  openEditDialog,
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
    >
      <template #actions>
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          :disabled="isLoading || isSavingTask || pendingTaskIds.size > 0 || taskDialogVisible"
          @click="loadPage"
        >
          <RefreshCw :size="18" />
        </Button>
        <Button
          v-if="canWrite && !showArchive"
          type="button"
          label="Nowe zadanie"
          :disabled="isLoading || !users.length"
          @click="openCreateDialog"
        >
          <template #icon><Plus :size="18" /></template>
        </Button>
      </template>
    </AppPageHeader>

    <AppStatistics
      aria-label="Podsumowanie wybranego widoku zadań"
      :items="[
        {
          icon: ClipboardList,
          label: showArchive ? 'W archiwum' : 'Na liście',
          value: tasks.length,
        },
        { icon: Circle, label: 'Niezrobione', value: tasks.length - doneCount },
        { icon: UserRound, label: 'Przypisane do mnie', value: assignedToMeCount },
      ]"
    />

    <AppFilterBar class="todo-page__filters" aria-label="Filtry zadań">
      <template #search>
        <Search :size="17" />
        <InputText
          v-model="search"
          aria-label="Szukaj zadań"
          placeholder="Szukaj po treści lub osobie"
        />
      </template>
      <div class="todo-page__views" role="group" aria-label="Widok zadań">
        <Button
          type="button"
          label="Lista"
          size="small"
          :text="showArchive"
          :severity="showArchive ? 'secondary' : undefined"
          :aria-pressed="!showArchive"
          :disabled="isSavingTask || pendingTaskIds.size > 0"
          @click="showArchive = false"
        />
        <Button
          type="button"
          label="Archiwum"
          size="small"
          :text="!showArchive"
          :severity="showArchive ? undefined : 'secondary'"
          :aria-pressed="showArchive"
          :disabled="isSavingTask || pendingTaskIds.size > 0"
          @click="showArchive = true"
        />
      </div>
      <template #actions>
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Wyczyść wyszukiwanie"
          aria-label="Wyczyść wyszukiwanie"
          :disabled="!search"
          @click="search = ''"
        >
          <FilterX :size="17" />
        </Button>
      </template>
    </AppFilterBar>

    <section
      class="todo-page__list"
      :aria-label="showArchive ? 'Archiwum zadań' : 'Zadania'"
      :aria-busy="isLoading"
    >
      <header class="todo-page__list-header">
        <h2>{{ showArchive ? 'Archiwum' : 'Zadania' }}</h2>
        <span v-if="!isLoading && !loadError">{{ filteredTasks.length }} pozycji</span>
      </header>
      <div v-if="isLoadingVisible" class="todo-page__state">
        <ProgressSpinner :stroke-width="4" aria-label="Ładowanie zadań" />
        <span>Ładuję zadania...</span>
      </div>
      <Message v-else-if="loadError" severity="error">{{ loadError }}</Message>
      <div v-else-if="!isLoading && !filteredTasks.length" class="todo-page__state">
        <ListTodo :size="44" />
        <strong>{{
          search.trim() ? 'Brak wyników' : showArchive ? 'Archiwum jest puste' : 'Brak zadań'
        }}</strong>
        <span>{{
          search.trim()
            ? 'Nie ma zadań pasujących do wyszukiwania.'
            : showArchive
              ? 'Zarchiwizowane zadania pojawią się tutaj.'
              : 'Nie ma jeszcze zadań do wyświetlenia.'
        }}</span>
      </div>
      <ul v-else class="todo-page__rows">
        <TodoTaskRow
          v-for="task in filteredTasks"
          :key="task.id"
          :task="task"
          :can-write="canWrite"
          :can-manage="canManageTask(task)"
          :is-saving="pendingTaskIds.has(task.id)"
          @edit="openEditDialog(task)"
          @toggle-done="patchTask(task, { isDone: !task.isDone })"
          @toggle-archive="patchTask(task, { isArchived: !task.isArchived })"
          @delete="confirmDeleteTask(task)"
        />
      </ul>
    </section>

    <TodoTaskDialog
      v-model:visible="taskDialogVisible"
      :task="editedTask"
      :users="users"
      :can-manage-assignments="canManageAssignments"
      :is-saving="isSavingTask"
      :error="formError"
      @submit="saveTask"
    />
  </main>
</template>

<style scoped>
.todo-page {
  display: grid;
  gap: 18px;
}
.todo-page__filters :deep(.app-filter-bar__controls) {
  flex: 0 0 auto;
}
.todo-page__views {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
}
.todo-page__views :deep(.p-button) {
  min-height: 30px;
  padding: 5px 12px;
}
.todo-page__list {
  min-width: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--app-surface);
  box-shadow: 0 16px 42px color-mix(in srgb, var(--color-primary-900) 7%, transparent);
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
.todo-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  padding: 16px;
  color: var(--app-text-muted);
  text-align: center;
}
.todo-page__state strong {
  color: var(--app-text);
  font-weight: 950;
}
</style>
