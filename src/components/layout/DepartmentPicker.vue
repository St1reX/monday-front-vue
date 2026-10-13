<script setup lang="ts">
import { computed } from 'vue'
import { Building2 } from '@lucide/vue'
import Select from 'primevue/select'

type Department = {
  id: number
  slug: string
  name: string
  shortcut: string | null
}

const props = defineProps<{
  departments: Department[]
  selectedSlug: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  select: [slug: string]
}>()

const selectedDepartment = computed(() =>
  props.departments.find((department) => department.slug === props.selectedSlug),
)

function getInitial(value: string): string {
  return value.trim().slice(0, 1).toUpperCase()
}

function selectDepartment(slug: string | null | undefined): void {
  if (slug) emit('select', slug)
}
</script>

<template>
  <section class="department-picker">
    <span class="department-picker__label"><Building2 :size="18" /> Dział</span>
    <Select
      class="department-picker__select"
      :model-value="selectedSlug"
      :options="departments"
      option-label="name"
      option-value="slug"
      :disabled="disabled"
      aria-label="Wybierz dział"
      @update:model-value="selectDepartment"
    >
      <template #value="{ value }">
        <template v-if="value && selectedDepartment">
          <strong class="department-picker__shortcut">
            {{ getInitial(selectedDepartment.shortcut || selectedDepartment.name) }}
          </strong>
          <span>{{ selectedDepartment.name }}</span>
        </template>
        <span v-else>Wybierz dział</span>
      </template>
      <template #option="{ option }">
        <strong class="department-picker__shortcut">{{ getInitial(option.shortcut || option.name) }}</strong>
        <span>{{ option.name }}</span>
      </template>
    </Select>
  </section>
</template>

<style scoped>
.department-picker {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #dfe7f0;
  border-radius: 12px;
  background: linear-gradient(120deg, #fff 0%, #f7faff 100%);
  box-shadow: 0 4px 12px rgb(15 23 42 / 3%);
}
.department-picker__label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: 0 0 auto;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 850;
  text-transform: uppercase;
}
.department-picker__label svg { color: var(--app-primary); }
.department-picker__select { width: min(320px, 100%); }
.department-picker__select :deep(.p-select-label),
.department-picker__select :deep(.p-select-option) {
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 800;
}
.department-picker__shortcut {
  width: 28px;
  height: 28px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-weight: 950;
}
@media (max-width: 560px) {
  .department-picker { align-items: stretch; flex-direction: column; }
  .department-picker__select { width: 100%; }
}
</style>
