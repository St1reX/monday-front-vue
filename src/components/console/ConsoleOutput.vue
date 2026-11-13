<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ConsoleLine } from './console.types'

const props = defineProps<{ lines: ConsoleLine[] }>()
const output = ref<HTMLDivElement | null>(null)

watch(
  () => props.lines.length,
  () => {
    if (output.value) output.value.scrollTop = output.value.scrollHeight
  },
  { flush: 'post' },
)
</script>

<template>
  <div
    ref="output"
    class="monday-console__output"
    role="log"
    aria-label="Wyniki poleceń"
    tabindex="0"
  >
    <p
      v-for="(line, index) in lines"
      :key="index"
      class="monday-console__line"
      :class="[`is-${line.type}`, { 'has-label': line.label }]"
    >
      <span v-if="line.type === 'command'" class="monday-console__prompt" aria-hidden="true"
        >❯</span
      >
      <span v-else-if="line.type === 'error'" class="monday-console__error-mark" aria-hidden="true"
        >!</span
      >
      <span v-if="line.label" class="monday-console__label">{{ line.label }}</span>
      <span>{{ line.text }}</span>
    </p>
  </div>
</template>

<style scoped>
.monday-console__output {
  flex: 1;
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
  padding: 20px;
  border: 1px solid #263244;
  border-radius: var(--app-radius-sm);
  background: #090e16;
  color: #d1dcea;
  font-size: 0.85rem;
  line-height: 1.75;
}
.monday-console__line {
  margin: 0;
  padding: 4px 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.monday-console__line.has-label {
  display: grid;
  grid-template-columns: minmax(140px, 22%) minmax(0, 1fr);
  gap: 16px;
  padding: 7px 0;
  border-bottom: 1px solid #17212e;
}
.monday-console__label {
  color: #89c7ff;
  font-weight: 600;
}
.monday-console__line.is-command {
  display: flex;
  gap: 12px;
  margin: 24px 0 12px;
  padding: 10px 14px;
  border-left: 3px solid #5af0bd;
  border-radius: 0 var(--app-radius-sm) var(--app-radius-sm) 0;
  background: #162434;
  color: #f2f7ff;
  font-weight: 600;
}
.monday-console__line.is-command:first-child {
  margin-top: 0;
}
.monday-console__prompt {
  flex-shrink: 0;
  color: #5af0bd;
}
.monday-console__line.is-heading {
  margin-top: 16px;
  padding-bottom: 8px;
  color: #f2f7ff;
  font-size: 0.9rem;
  font-weight: 700;
}
.monday-console__line.is-heading:first-child {
  margin-top: 0;
}
.monday-console__line.is-muted {
  color: #93a6bf;
  font-size: 0.78rem;
}
.monday-console__line.is-error {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #603442;
  border-radius: var(--app-radius-sm);
  background: #2b1923;
  color: #ffb1bb;
}
.monday-console__error-mark {
  font-weight: 700;
}

@media (max-width: 600px) {
  .monday-console__output {
    padding: 12px;
    font-size: 0.78rem;
  }
  .monday-console__line.has-label {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }
}
</style>
