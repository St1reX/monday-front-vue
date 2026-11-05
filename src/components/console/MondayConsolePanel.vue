<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Terminal, X } from '@lucide/vue'

import MondayConsole from '@/components/console/MondayConsole.vue'

const isVisible = ref(false)

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false

  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
}

function togglePanel(): void {
  isVisible.value = !isVisible.value
}

function handleGlobalKeydown(event: KeyboardEvent): void {
  if (
    event.code !== 'Backquote' ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    isEditableElement(event.target)
  ) {
    return
  }

  event.preventDefault()
  togglePanel()
}

function closePanel(): void {
  isVisible.value = false
}

onMounted(() => window.addEventListener('keydown', handleGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleGlobalKeydown))
</script>

<template>
  <aside v-show="isVisible" class="monday-console-panel" aria-label="Konsola MONDAY">
    <header class="monday-console-panel__header">
      <div class="monday-console-panel__title">
        <Terminal :size="20" aria-hidden="true" />
        <div>
          <strong>MONDAY.exe</strong>
          <span>Konsola poleceń</span>
        </div>
      </div>
      <button
        type="button"
        class="monday-console-panel__close"
        aria-label="Zamknij konsolę"
        @click="closePanel"
      >
        <X :size="20" />
      </button>
    </header>

    <MondayConsole :active="isVisible" @close="closePanel" />
  </aside>
</template>

<style scoped>
.monday-console-panel {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  width: min(1040px, calc(100vw - 36px));
  height: min(720px, calc(100dvh - 36px));
  overflow: hidden;
  border: 1px solid #344155;
  border-radius: var(--app-radius-lg);
  background: #10151e;
  box-shadow: 0 20px 60px rgba(8, 12, 20, 0.48);
  color: #d9e1ed;
}
.monday-console-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 16px 20px;
  border-bottom: 1px solid #263244;
}
.monday-console-panel__title {
  display: flex;
  align-items: center;
  gap: 12px;
}
.monday-console-panel__title svg {
  color: #5af0bd;
}
.monday-console-panel__title strong,
.monday-console-panel__title span {
  display: block;
}
.monday-console-panel__title strong {
  font-size: 0.95rem;
  letter-spacing: 0.04em;
}
.monday-console-panel__title span {
  margin-top: 3px;
  color: #a0aec0;
  font-size: 0.75rem;
}
.monday-console-panel__close {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid #344155;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: #b9c6d8;
  cursor: pointer;
}
.monday-console-panel__close:hover,
.monday-console-panel__close:focus-visible {
  background: #35232d;
  color: #ff9da6;
}
@media (max-width: 600px) {
  .monday-console-panel {
    right: 10px;
    bottom: 10px;
    width: calc(100vw - 20px);
    height: calc(100dvh - 20px);
  }
  .monday-console-panel__header {
    padding: 12px;
  }
}
</style>
