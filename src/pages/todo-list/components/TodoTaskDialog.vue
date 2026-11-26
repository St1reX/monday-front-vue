<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Check, Plus, X } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import SelectButton from 'primevue/selectbutton'
import Textarea from 'primevue/textarea'
import { TODO_PRIORITY_OPTIONS } from '@/constants/todo-list/todoPriority'
import type { TodoSource, TodoTaskInput } from '@/types/todo-list/requests/todoList.request.types'
import type {
  TodoDepartment,
  TodoTask,
  TodoUser,
} from '@/types/todo-list/responses/todoList.response.types'
import TodoPriorityLabel from './TodoPriorityLabel.vue'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  task: TodoTask | null
  users: TodoUser[]
  departments: TodoDepartment[]
  source: TodoSource
  canManageAssignments: boolean
  isSaving: boolean
  error: string | null
}>()

const emit = defineEmits<{ submit: [input: TodoTaskInput] }>()
const form = reactive<TodoTaskInput>({ text: '', priority: 1, assignees: [], departmentIds: [] })
const assignmentSource = ref<TodoSource>('users')
const departmentOptions = computed(() => {
  const options = new Map(props.departments.map((department) => [department.id, department]))
  for (const department of props.task?.departments ?? []) options.set(department.id, department)
  return [...options.values()].sort((first, second) => first.name.localeCompare(second.name, 'pl'))
})

function changeAssignmentSource(source: TodoSource): void {
  if (source === assignmentSource.value) return
  assignmentSource.value = source
  form.assignees = []
  form.departmentIds = []
}

watch(
  () => [visible.value, props.task] as const,
  () => {
    if (!visible.value) return
    form.text = props.task?.text ?? ''
    form.priority = props.task?.priority ?? 1
    form.assignees = props.task?.assignees.map((user) => user.id) ?? []
    form.departmentIds = props.task?.departments.map((department) => department.id) ?? []
    assignmentSource.value = props.task
      ? props.task.departments.length
        ? 'departments'
        : 'users'
      : props.source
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
      @submit.prevent="
        emit('submit', {
          ...form,
          assignees: assignmentSource === 'users' ? [...form.assignees] : [],
          departmentIds: assignmentSource === 'departments' ? [...form.departmentIds] : [],
        })
      "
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
      <div class="todo-dialog__field">
        <span id="todo-priority-label">Priorytet</span>
        <SelectButton
          v-model="form.priority"
          class="todo-dialog__priorities"
          :options="TODO_PRIORITY_OPTIONS"
          option-label="label"
          option-value="value"
          :disabled="isSaving"
          :allow-empty="false"
          aria-labelledby="todo-priority-label"
        >
          <template #option="{ option }">
            <TodoPriorityLabel :priority="option.value" />
          </template>
        </SelectButton>
      </div>
      <div class="todo-dialog__field">
        <span id="todo-assignment-label">Przypisanie</span>
        <SelectButton
          :model-value="assignmentSource"
          :options="[
            { value: 'users', label: 'Zadania dla osób' },
            { value: 'departments', label: 'Zadania działowe' },
          ]"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          :disabled="!canManageAssignments || isSaving"
          aria-labelledby="todo-assignment-label"
          @update:model-value="changeAssignmentSource"
        />
      </div>
      <label v-if="assignmentSource === 'users'">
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
      <label v-else>
        <span>Działy</span>
        <MultiSelect
          v-model="form.departmentIds"
          :options="departmentOptions"
          option-label="name"
          option-value="id"
          display="chip"
          filter
          fluid
          :show-toggle-all="false"
          :disabled="!canManageAssignments || isSaving"
          placeholder="Wybierz przynajmniej jeden dział"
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
          :disabled="isSaving"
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
.todo-dialog__form label,
.todo-dialog__field {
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
.todo-dialog__priorities {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}
.todo-dialog__priorities :deep(.p-togglebutton) {
  min-width: 0;
  padding: 12px 4px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  box-shadow: none;
}
.todo-dialog__priorities :deep(.p-togglebutton-content) {
  padding: 0;
  background: transparent;
  box-shadow: none;
}
.todo-dialog__priorities :deep(.p-togglebutton:not(:disabled):not(.p-togglebutton-checked):hover) {
  border-color: var(--app-border-strong);
  background: var(--app-surface-muted);
}
.todo-dialog__priorities :deep(.p-togglebutton-checked) {
  border-color: var(--app-primary);
  background: var(--app-primary-bg);
  box-shadow: 0 0 0 1px var(--app-primary);
}
@media (max-width: 420px) {
  .todo-dialog__priorities {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
