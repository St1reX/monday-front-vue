<script setup lang="ts" generic="T extends string">
import { computed, ref, type Component } from 'vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import type { SelectMethods } from 'primevue/select'

const props = defineProps<{
  source: T
  options: { value: T; label: string; description: string; icon: Component }[]
  disabled?: boolean
  label: string
  selectLabel: string
}>()
const emit = defineEmits<{ select: [source: T] }>()
const sourceSelect = ref<SelectMethods | null>(null)
const selectedSource = computed(() => props.options.find((option) => option.value === props.source))

function selectSource(source: T | null | undefined): void {
  if (source) emit('select', source)
}
</script>

<template>
  <section class="app-source-picker">
    <span class="app-source-picker__icon">
      <component :is="selectedSource?.icon" :size="18" />
    </span>
    <div class="app-source-picker__content">
      <span>{{ label }}</span>
      <strong>{{ selectedSource?.label }}</strong>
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
      class="app-source-picker__select"
      :model-value="source"
      :options="options"
      option-label="label"
      option-value="value"
      :disabled="disabled"
      :pt="{
        overlay: { class: 'app-source-picker__overlay' },
        option: { class: 'app-source-picker__option' },
      }"
      :aria-label="selectLabel"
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
.app-source-picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 68px;
  padding: 12px 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-sm);
}
.app-source-picker__icon {
  width: 36px;
  height: 36px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.app-source-picker__content {
  display: grid;
  flex: 1;
  gap: 2px;
}
.app-source-picker__content span {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}
.app-source-picker__content strong {
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 900;
}
.app-source-picker__select {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}
:global(.app-source-picker__option) {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 800;
}
:global(.app-source-picker__option > span) {
  display: grid;
  gap: 2px;
}
:global(.app-source-picker__option small) {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 700;
}
:global(.app-source-picker__overlay) {
  width: min(380px, calc(100vw - 32px));
}
</style>
