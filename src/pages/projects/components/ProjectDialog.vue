<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Check, X } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'

import AppImage from '@/components/common/AppImage.vue'
import type {
  ProjectStatus,
  Project,
  ProjectUser,
} from '@/types/projects/responses/projects.response.types'
import type { ProjectFormValues } from '@/types/projects/views/projects.view.types'
import { getAcronym } from '@/utils/formatting/stringUtils'

const props = defineProps<{
  visible: boolean
  project: Project | null
  statuses: ProjectStatus[]
  users: ProjectUser[]
  canManageAssignments: boolean
  error: string | null
  isSaving: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  submit: [values: ProjectFormValues]
}>()

const form = reactive<ProjectFormValues>({
  title: '',
  description: '',
  status: null,
  assignees: [],
})

const dialogTitle = computed(() => (props.project ? 'Edytuj projekt' : 'Nowy projekt'))
const visibleModel = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value),
})

watch(
  () => [props.visible, props.project] as const,
  () => {
    if (!props.visible) {
      return
    }

    Object.assign(form, {
      id: props.project?.id,
      title: props.project?.title ?? '',
      description: props.project?.description ?? '',
      status:
        props.project?.status.code ?? props.statuses.find((status) => status.isDefault)?.code ?? null,
      assignees: props.project?.assignees.map((assignee) => assignee.id) ?? [],
    })
  },
  { immediate: true },
)

function submit(): void {
  emit('submit', { ...form })
}
</script>

<template>
  <Dialog
    v-model:visible="visibleModel"
    modal
    :draggable="false"
    :header="dialogTitle"
    class="project-dialog"
  >
    <form class="project-dialog__form" @submit.prevent="submit">
      <Message v-if="error" severity="error">
        {{ error }}
      </Message>

      <label>
        <span>Tytuł</span>
        <InputText v-model="form.title" placeholder="Co trzeba zrobić?" fluid />
      </label>

      <label>
        <span>Opis</span>
        <Textarea
          v-model="form.description"
          rows="5"
          auto-resize
          placeholder="Kontekst, ustalenia, linki albo kroki do wykonania"
          fluid
        />
      </label>

      <label>
        <span>Status</span>
        <Select
          v-model="form.status"
          :options="statuses"
          option-label="label"
          option-value="code"
          fluid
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
          :disabled="!canManageAssignments"
          placeholder="Wybierz osoby"
        >
          <template #option="{ option }">
            <div class="project-dialog__user-option">
              <AppImage
                class="project-dialog__user-avatar"
                :image-path="option.avatar"
                :alt="`Zdjęcie profilowe: ${option.username}`"
                :fallback-text="getAcronym(option.username)"
                fit="cover"
              />
              <span>{{ option.username }}</span>
            </div>
          </template>
        </MultiSelect>
      </label>

      <div class="project-dialog__actions">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          @click="visibleModel = false"
        >
          <template #icon>
            <X :size="17" />
          </template>
        </Button>
        <Button type="submit" label="Zapisz" :loading="isSaving">
          <template #icon>
            <Check :size="17" />
          </template>
        </Button>
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.project-dialog__form {
  width: min(760px, 82vw);
  display: grid;
  gap: 16px;
}

.project-dialog__form label {
  display: grid;
  gap: 7px;
}

.project-dialog__form label > span {
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.project-dialog__user-option {
  display: flex;
  align-items: center;
  gap: 9px;
}

.project-dialog__user-avatar {
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}

.project-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}

@media (max-width: 640px) {
  .project-dialog__actions {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
