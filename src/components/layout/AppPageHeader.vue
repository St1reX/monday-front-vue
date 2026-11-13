<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  eyebrow: string
  title: string
  description: string
  icon: Component
}>()
</script>

<template>
  <section class="app-page-header">
    <div class="app-page-header__title">
      <span class="app-page-header__title-mark"><component :is="icon" :size="23" /></span>
      <div>
        <span class="app-page-header__eyebrow">{{ eyebrow }}</span>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
    </div>
    <div v-if="$slots.actions" class="app-page-header__actions">
      <slot name="actions" />
    </div>
  </section>
</template>

<style scoped>
.app-page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 24px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: linear-gradient(120deg, var(--app-surface) 0%, var(--app-surface-tinted) 100%);
  box-shadow: var(--app-shadow-panel);
}
.app-page-header__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}
.app-page-header__title > div { min-width: 0; }
.app-page-header__title-mark {
  width: 56px;
  height: 56px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-lg);
  background: var(--app-primary);
  color: var(--app-on-primary);
  box-shadow: 0 8px 16px color-mix(in srgb, var(--app-primary) 26%, transparent);
}
.app-page-header__eyebrow {
  color: var(--app-primary);
  font-size: 0.76rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.app-page-header h1 {
  margin: 4px 0 0;
  color: var(--app-text);
  font-size: clamp(1.45rem, 2vw, 1.75rem);
  font-weight: 950;
  letter-spacing: -0.025em;
  overflow-wrap: anywhere;
}
.app-page-header p {
  margin: 6px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}
.app-page-header__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
}
@media (max-width: 720px) {
  .app-page-header { align-items: flex-start; flex-direction: column; padding: 20px; }
  .app-page-header__actions { justify-content: flex-start; }
  .app-page-header__title-mark { width: 46px; height: 46px; }
}
</style>
