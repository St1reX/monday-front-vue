<script setup lang="ts">
import { computed } from 'vue'
import Editor from 'primevue/editor'

const props = withDefaults(
  defineProps<{
    modelValue: string
    height?: number
  }>(),
  { height: 260 },
)

defineEmits<{
  'update:modelValue': [value: string]
}>()

const editorStyle = computed(() => `height: ${props.height}px`)
</script>

<template>
  <Editor
    :model-value="modelValue"
    class="announcement-editor"
    :editor-style="editorStyle"
    placeholder="Treść ogłoszenia"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template #toolbar>
      <span class="ql-formats">
        <button class="ql-bold" type="button" title="Pogrubienie" />
        <button class="ql-italic" type="button" title="Kursywa" />
        <button class="ql-underline" type="button" title="Podkreślenie" />
      </span>
      <span class="ql-formats">
        <button class="ql-list" value="bullet" type="button" title="Lista punktowana" />
        <button class="ql-list" value="ordered" type="button" title="Lista numerowana" />
      </span>
      <span class="ql-formats">
        <button class="ql-link" type="button" title="Link" />
        <button class="ql-clean" type="button" title="Wyczyść formatowanie" />
      </span>
    </template>
  </Editor>
</template>

<style scoped>
.announcement-editor {
  min-width: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 24%, transparent);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.announcement-editor:focus-within {
  border-color: color-mix(in srgb, var(--color-primary-900) 38%, transparent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--app-primary) 8%, transparent);
}

.announcement-editor :deep(.p-editor-toolbar) {
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  background: var(--color-neutral-50);
}

.announcement-editor :deep(.p-editor-content) {
  min-width: 0;
  border: 0;
  color: var(--app-text-soft);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.65;
}

.announcement-editor :deep(.ql-editor) {
  min-height: 100%;
  overflow-wrap: anywhere;
}
</style>
