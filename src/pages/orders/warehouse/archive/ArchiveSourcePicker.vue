<script setup lang="ts">
import { computed, ref } from 'vue'
import { Archive, FileWarning } from '@lucide/vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import type { SelectMethods } from 'primevue/select'

export type ArchiveSource = 'warehouse' | 'shortages'

const props = defineProps<{ source: ArchiveSource; disabled?: boolean }>()
const emit = defineEmits<{ select: [source: ArchiveSource] }>()

const sourceSelect = ref<SelectMethods | null>(null)
const sources = [
  {
    label: 'Hurt',
    value: 'warehouse' as const,
    description: 'Zamówienia magazynowe',
    icon: Archive,
  },
  {
    label: 'Braki',
    value: 'shortages' as const,
    description: 'Zakończone braki produkcyjne',
    icon: FileWarning,
  },
]
const selectedSource = computed(
  () => sources.find((source) => source.value === props.source) ?? sources[0]!,
)

function selectSource(source: ArchiveSource | null | undefined): void {
  if (source) emit('select', source)
}
</script>

<template>
  <section class="archive-source-picker">
    <span class="archive-source-picker__icon">
      <component :is="selectedSource.icon" :size="18" />
    </span>
    <div class="archive-source-picker__content">
      <span>Źródło archiwum</span>
      <strong>{{ selectedSource.label }}</strong>
    </div>
    <Button
      type="button"
      label="Zmień źródło"
      severity="secondary"
      outlined
      size="small"
      :disabled="disabled"
      @click="sourceSelect?.show(true)"
    />
    <Select
      ref="sourceSelect"
      class="archive-source-picker__select"
      :model-value="source"
      :options="sources"
      option-label="label"
      option-value="value"
      :disabled="disabled"
      :pt="{
        overlay: { class: 'archive-source-picker__overlay' },
        option: { class: 'archive-source-picker__option' },
      }"
      aria-label="Wybierz źródło archiwum"
      @update:model-value="selectSource"
    >
      <template #option="{ option }">
        <component :is="option.icon" :size="18" />
        <span
          ><strong>{{ option.label }}</strong
          ><small>{{ option.description }}</small></span
        >
      </template>
    </Select>
  </section>
</template>

<style scoped>
.archive-source-picker {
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
.archive-source-picker__icon {
  width: 36px;
  height: 36px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-50);
  color: var(--app-primary);
}
.archive-source-picker__content {
  display: grid;
  flex: 1;
  gap: 2px;
}
.archive-source-picker__content span {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}
.archive-source-picker__content strong {
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 900;
}
.archive-source-picker__select {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}
:global(.archive-source-picker__option) {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 800;
}
:global(.archive-source-picker__option > span) {
  display: grid;
  gap: 2px;
}
:global(.archive-source-picker__option small) {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 700;
}
:global(.archive-source-picker__overlay) {
  width: min(380px, calc(100vw - 32px));
}
</style>
