<script setup lang="ts">
import { computed, ref } from 'vue'
import { Building2 } from '@lucide/vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import type { SelectMethods } from 'primevue/select'

import { getInitial } from '@/utils/formatting/stringUtils'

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

const departmentSelect = ref<SelectMethods | null>(null)

const selectedDepartment = computed(() =>
  props.departments.find((department) => department.slug === props.selectedSlug),
)

function selectDepartment(slug: string | null | undefined): void {
  if (slug) emit('select', slug)
}

function showDepartmentOptions(): void {
  departmentSelect.value?.show(true)
}
</script>

<template>
  <section class="department-picker">
    <span class="department-picker__icon"><Building2 :size="18" /></span>
    <div class="department-picker__content">
      <span>Przeglądasz dział</span>
      <strong>{{ selectedDepartment?.name ?? 'Wybierz dział' }}</strong>
    </div>
    <Button
      type="button"
      label="Zmień dział"
      severity="secondary"
      outlined
      size="small"
      :disabled="disabled"
      @click="showDepartmentOptions"
    />
    <Select
      ref="departmentSelect"
      class="department-picker__select"
      :model-value="selectedSlug"
      :options="departments"
      option-label="name"
      option-value="slug"
      :disabled="disabled"
      :pt="{
        overlay: { class: 'department-picker__overlay' },
        option: { class: 'department-picker__option' },
      }"
      aria-label="Wybierz dział"
      @update:model-value="selectDepartment"
    >
      <template #option="{ option }">
        <strong class="department-picker__shortcut">{{ getInitial(option.shortcut || option.name) }}</strong>
        <span>{{ option.name }}</span>
      </template>
    </Select>
  </section>
</template>

<style scoped>
.department-picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 68px;
  padding: 12px 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--color-white);
  box-shadow: var(--app-shadow-sm);
}

.department-picker__icon {
  width: 36px;
  height: 36px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.department-picker__content {
  display: grid;
  flex: 1;
  gap: 2px;
}

.department-picker__content span {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}

.department-picker__content strong {
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 900;
}

.department-picker__select {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

:global(.department-picker__option) {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 800;
}

:global(.department-picker__overlay) {
  width: min(380px, calc(100vw - 32px));
}

.department-picker__shortcut {
  width: 28px;
  height: 28px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-weight: 950;
}

@media (max-width: 560px) {
  .department-picker {
    align-items: flex-start;
  }

  .department-picker :deep(.p-button) {
    align-self: center;
  }
}
</style>
