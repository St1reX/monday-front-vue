<script setup lang="ts">
import { reactive } from 'vue'
import { Check, Plus, X } from '@lucide/vue'
import Button from 'primevue/button'
import MultiSelect from 'primevue/multiselect'
import Textarea from 'primevue/textarea'
import Message from 'primevue/message'
import type { TodoTaskInput } from '@/types/todo-list/requests/todoList.request.types'
import type { TodoTask, TodoUser } from '@/types/todo-list/responses/todoList.response.types'

const props = defineProps<{
  task?: TodoTask
  users: TodoUser[]
  canManageAssignments: boolean
  isSaving: boolean
  isDisabled?: boolean
  error: string | null
}>()

const emit = defineEmits<{
  submit: [input: TodoTaskInput]
  cancel: []
}>()

const form = reactive<TodoTaskInput>({
  text: props.task?.text ?? '',
  assignees: props.task?.assignees.map((user) => user.id) ?? [],
})
</script>

<template>
  <form
    class="todo-form"
    :aria-label="task ? 'Edycja zadania' : 'Nowe zadanie'"
    @submit.prevent="emit('submit', { text: form.text, assignees: [...form.assignees] })"
  >
    <label class="todo-form__text">
      <span>Co trzeba zrobić?</span>
      <Textarea
        v-model="form.text"
        rows="2"
        auto-resize
        fluid
        required
        :disabled="isSaving || isDisabled"
        placeholder="Wpisz treść zadania…"
      />
    </label>
    <label class="todo-form__assignees">
      <span>Przypisani</span>
      <MultiSelect
        v-model="form.assignees"
        :options="users"
        option-label="username"
        option-value="id"
        display="chip"
        filter
        fluid
        :show-toggle-all="false"
        :disabled="!canManageAssignments || isSaving || isDisabled"
        placeholder="Wybierz przynajmniej jedną osobę"
      />
    </label>
    <div class="todo-form__actions">
      <Button
        v-if="task"
        type="button"
        label="Anuluj"
        severity="secondary"
        outlined
        :disabled="isSaving"
        @click="emit('cancel')"
      >
        <template #icon><X :size="16" /></template>
      </Button>
      <Button
        type="submit"
        :label="task ? 'Zapisz' : 'Dodaj zadanie'"
        :loading="isSaving"
        :disabled="!users.length || isDisabled"
      >
        <template #icon><Check v-if="task" :size="16" /><Plus v-else :size="16" /></template>
      </Button>
    </div>
    <Message v-if="error" severity="error" class="todo-form__error">{{ error }}</Message>
  </form>
</template>

<style scoped>
.todo-form {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(240px, 1fr);
  gap: 14px;
}
.todo-form label {
  min-width: 0;
  display: grid;
  align-content: start;
  gap: 7px;
}
.todo-form label > span {
  color: var(--app-text-muted);
  font-size: 0.85rem;
}
.todo-form__actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}
.todo-form__error {
  grid-column: 1 / -1;
}
@media (max-width: 700px) {
  .todo-form {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
