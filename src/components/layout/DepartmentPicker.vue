<script setup lang="ts">
type Department = {
  id: number
  slug: string
  name: string
  shortcut: string | null
}

defineProps<{
  departments: Department[]
  selectedSlug: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  select: [slug: string]
}>()

function getInitial(value: string): string {
  return value.trim().slice(0, 1).toUpperCase()
}
</script>

<template>
  <section class="department-picker">
    <button
      v-for="department in departments"
      :key="department.id"
      type="button"
      class="department-picker__item"
      :class="{ 'is-active': department.slug === selectedSlug }"
      :disabled="disabled"
      :aria-pressed="department.slug === selectedSlug"
      @click="emit('select', department.slug)"
    >
      <strong>{{ getInitial(department.shortcut || department.name) }}</strong>
      <span>{{ department.name }}</span>
    </button>
  </section>
</template>

<style scoped>
.department-picker {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
}
.department-picker__item {
  min-width: 0;
  min-height: 62px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px;
  border: 1px solid #dfe7f0;
  border-radius: 12px;
  background: linear-gradient(135deg, #fff 0%, #f8fbff 100%);
  box-shadow: 0 4px 12px rgb(15 23 42 / 3%);
  color: var(--app-text);
  cursor: pointer;
  font-weight: 850;
  text-align: left;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}
.department-picker__item:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--app-primary) 35%, #dfe7f0);
  box-shadow: 0 8px 18px rgb(15 23 42 / 8%);
  transform: translateY(-1px);
}
.department-picker__item strong {
  width: 42px;
  height: 42px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.9rem;
  font-weight: 950;
}
.department-picker__item span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.department-picker__item.is-active {
  border-color: var(--app-primary);
  background: linear-gradient(120deg, var(--color-primary-50) 0%, #fff 100%);
  box-shadow: 0 8px 18px color-mix(in srgb, var(--app-primary) 13%, transparent);
  color: var(--app-primary);
}
.department-picker__item.is-active strong {
  background: var(--app-primary);
  color: var(--color-white);
  box-shadow: 0 6px 12px color-mix(in srgb, var(--app-primary) 24%, transparent);
}
.department-picker__item:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--app-primary) 30%, transparent);
  outline-offset: 2px;
}
.department-picker__item:disabled {
  cursor: wait;
  opacity: 0.6;
}
@media (max-width: 560px) {
  .department-picker { grid-template-columns: 1fr; }
}
</style>
