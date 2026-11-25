<script setup lang="ts">
import { reactive, watch } from 'vue'
import { Check, Plus, X } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import Textarea from 'primevue/textarea'
import type { TodoTaskInput } from '@/types/todo-list/requests/todoList.request.types'
import type { TodoTask, TodoUser } from '@/types/todo-list/responses/todoList.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  task: TodoTask | null
  users: TodoUser[]
  canManageAssignments: boolean
  isSaving: boolean
  error: string | null
}>()

const emit = defineEmits<{ submit: [input: TodoTaskInput] }>()
const form = reactive<TodoTaskInput>({ text: '', assignees: [] })

watch(
  () => [visible.value, props.task] as const,
  () => {
    if (!visible.value) return
    form.text = props.task?.text ?? ''
    form.assignees = props.task?.assignees.map((user) => user.id) ?? []
  },
  { immediate: true },
)
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :header="task ? 'Edytuj zadanie' : 'Nowe zadanie'"
    :closable="!isSaving"
    :close-on-escape="!isSaving"
    :style="{ width: 'min(560px, calc(100vw - 24px))' }"
  >
    <form
      class="todo-dialog__form"
      @submit.prevent="emit('submit', { text: form.text, assignees: [...form.assignees] })"
    >
      <Message v-if="error" severity="error">{{ error }}</Message>
      <label>
        <span>Co trzeba zrobić?</span>
        <Textarea
          v-model="form.text"
          rows="4"
          auto-resize
          fluid
          required
          autofocus
          :disabled="isSaving"
          placeholder="Wpisz treść zadania…"
        />
      </label>
      <label>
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
          :disabled="!canManageAssignments || isSaving"
          placeholder="Wybierz przynajmniej jedną osobę"
        />
      </label>
      <div class="todo-dialog__actions">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          :disabled="isSaving"
          @click="visible = false"
        >
          <template #icon><X :size="17" /></template>
        </Button>
        <Button
          type="submit"
          :label="task ? 'Zapisz' : 'Dodaj zadanie'"
          :loading="isSaving"
          :disabled="isSaving || !users.length"
        >
          <template #icon><Check v-if="task" :size="17" /><Plus v-else :size="17" /></template>
        </Button>
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.todo-dialog__form {
  display: grid;
  gap: 14px;
}
.todo-dialog__form label {
  min-width: 0;
  display: grid;
  gap: 6px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}
.todo-dialog__actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
