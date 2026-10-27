<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Terminal, X } from '@lucide/vue'

import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { administrationAccess } from '@/constants/access'

type FunPanelTab = 'terminal' | 'draw' | 'secret'

type TerminalLine = {
  text: string
  type: 'command' | 'response'
}

const router = useRouter()
const { canAccess } = useRequireAccess()
const isVisible = ref(false)
const activeTab = ref<FunPanelTab>('terminal')
const command = ref('')
const commandInput = ref<HTMLInputElement | null>(null)
const terminalLines = ref<TerminalLine[]>([
  { text: 'MONDAY FUN MODE v1.0', type: 'response' },
  { text: 'Wpisz help, aby zobaczyć komendy.', type: 'response' },
])
const drawResult = ref('')
const canOpenGames = computed(() => canAccess(administrationAccess.page))

const drawOptions = [
  'Kawa dla całego zespołu ☕',
  '5 minut przerwy od tabel 📊',
  'Następny playlistowy hit wybiera zwycięzca 🎵',
  'Dzisiaj bez spotkania, które mogło być mailem ✉️',
  'Bonusowy suchar od zespołu 🤝',
]

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false

  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
}

async function togglePanel(): Promise<void> {
  isVisible.value = !isVisible.value

  if (isVisible.value) {
    activeTab.value = 'terminal'
    await nextTick()
    commandInput.value?.focus()
  }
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
  void togglePanel()
}

function closePanel(): void {
  isVisible.value = false
}

function selectTab(tab: FunPanelTab): void {
  activeTab.value = tab
}

function submitCommand(): void {
  const value = command.value.trim().toLowerCase()
  if (!value) return

  terminalLines.value.push({ text: `> ${command.value.trim()}`, type: 'command' })
  command.value = ''

  if (value === 'help') {
    terminalLines.value.push({
      text: canOpenGames.value
        ? 'Dostępne komendy: help, games, clear, close.'
        : 'Dostępne komendy: help, clear, close.',
      type: 'response',
    })
    return
  }

  if (value === 'games') {
    if (!canOpenGames.value) {
      terminalLines.value.push({
        text: 'Ta komenda wymaga dostępu do panelu admina.',
        type: 'response',
      })
      return
    }

    terminalLines.value.push({ text: 'Uruchamiam Easter Egg…', type: 'response' })
    closePanel()
    void router.push({ name: 'admin-easter-egg' })
    return
  }

  if (value === 'clear') {
    terminalLines.value = []
    return
  }

  if (value === 'close') {
    closePanel()
    return
  }

  terminalLines.value.push({ text: `Nie znam komendy „${value}”. Wpisz help.`, type: 'response' })
}

function drawPrize(): void {
  const optionIndex = Math.floor(Math.random() * drawOptions.length)
  drawResult.value = drawOptions[optionIndex] ?? ''
}

onMounted(() => window.addEventListener('keydown', handleGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleGlobalKeydown))
</script>

<template>
  <aside v-if="isVisible" class="monday-fun-panel" aria-label="MONDAY Fun Mode">
    <header class="monday-fun-panel__header">
      <div class="monday-fun-panel__title">
        <Terminal :size="15" aria-hidden="true" />
        <strong>MONDAY.exe</strong>
      </div>
      <div class="monday-fun-panel__header-actions">
        <span class="monday-fun-panel__status is-warning" aria-hidden="true" />
        <button
          type="button"
          class="monday-fun-panel__close"
          aria-label="Zamknij"
          @click="closePanel"
        >
          <X :size="15" />
        </button>
      </div>
    </header>

    <div class="monday-fun-panel__tabs" role="tablist" aria-label="Tryby Fun Mode">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'terminal'"
        :class="{ 'is-active': activeTab === 'terminal' }"
        @click="selectTab('terminal')"
      >
        Terminal
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'draw'"
        :class="{ 'is-active': activeTab === 'draw' }"
        @click="selectTab('draw')"
      >
        Losowanie
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'secret'"
        :class="{ 'is-active': activeTab === 'secret' }"
        @click="selectTab('secret')"
      >
        Sekret
      </button>
    </div>

    <section v-if="activeTab === 'terminal'" class="monday-fun-panel__terminal" role="tabpanel">
      <div class="monday-fun-panel__output" aria-live="polite">
        <p v-for="(line, index) in terminalLines" :key="index" :class="`is-${line.type}`">
          {{ line.text }}
        </p>
      </div>
      <form class="monday-fun-panel__command" @submit.prevent="submitCommand">
        <input ref="commandInput" v-model="command" type="text" placeholder="Wpisz komendę…" />
        <button type="submit">Enter</button>
      </form>
    </section>

    <section v-else-if="activeTab === 'draw'" class="monday-fun-panel__empty-state" role="tabpanel">
      <p>Losowanie przerwy aktywne.</p>
      <strong v-if="drawResult">{{ drawResult }}</strong>
      <button type="button" @click="drawPrize">Losuj</button>
    </section>

    <section v-else class="monday-fun-panel__empty-state" role="tabpanel">
      <p>Najlepsze easter eggi odkrywa się przypadkiem.</p>
      <strong>Podpowiedź: wpisz <code>games</code> w terminalu.</strong>
    </section>
  </aside>
</template>

<style scoped>
.monday-fun-panel {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 1100;
  width: min(680px, calc(100vw - 36px));
  overflow: hidden;
  border: 1px solid #1c2432;
  border-radius: var(--app-radius-lg);
  background: #10151e;
  box-shadow: 0 20px 60px rgba(8, 12, 20, 0.38);
  color: #d9e1ed;
}
.monday-fun-panel__header,
.monday-fun-panel__header-actions,
.monday-fun-panel__title {
  display: flex;
  align-items: center;
}
.monday-fun-panel__header {
  justify-content: space-between;
  padding: 13px 14px 10px;
}
.monday-fun-panel__title {
  gap: 8px;
  font-size: 0.88rem;
}
.monday-fun-panel__title svg {
  color: #4ee0b7;
}
.monday-fun-panel__header-actions {
  gap: 8px;
}
.monday-fun-panel__status {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #ffcb67;
}
.monday-fun-panel__close {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  padding: 0;
  background: #fb7076;
  color: #10151e;
  line-height: 0;
  cursor: pointer;
}
.monday-fun-panel__close svg {
  display: block;
}
.monday-fun-panel__tabs {
  display: flex;
  gap: 8px;
  padding: 0 14px 10px;
}
.monday-fun-panel__tabs button {
  border: 0;
  border-radius: 999px;
  padding: 6px 11px;
  background: transparent;
  color: #aab2c0;
  font: inherit;
  font-size: 0.8rem;
  cursor: pointer;
}
.monday-fun-panel__tabs button.is-active {
  background: #252d39;
  color: var(--color-white);
}
.monday-fun-panel__terminal {
  padding: 0 12px 12px;
}
.monday-fun-panel__output {
  min-height: 138px;
  max-height: 230px;
  overflow: auto;
  padding: 13px 10px;
  border-radius: var(--app-radius-sm);
  background: #070a0f;
  color: #5af0bd;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.75rem;
  line-height: 1.65;
}
.monday-fun-panel__output p {
  margin: 0;
}
.monday-fun-panel__output .is-command {
  color: #d8e0eb;
}
.monday-fun-panel__command {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.monday-fun-panel__command input {
  min-width: 0;
  flex: 1;
  height: 30px;
  border: 1px solid #3d4655;
  border-radius: 999px;
  padding: 0 12px;
  background: #151a23;
  color: var(--color-white);
  font: inherit;
  font-size: 0.82rem;
}
.monday-fun-panel__command input:focus {
  border-color: #5af0bd;
  outline: 0;
}
.monday-fun-panel__command button,
.monday-fun-panel__empty-state button {
  border: 0;
  border-radius: 999px;
  padding: 0 14px;
  background: #f4f6fa;
  color: #10151e;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}
.monday-fun-panel__empty-state {
  min-height: 190px;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 16px;
  padding: 18px;
  border-top: 1px solid #202735;
  text-align: center;
}
.monday-fun-panel__empty-state p {
  margin: 0;
  color: #aab2c0;
}
.monday-fun-panel__empty-state strong {
  color: #5af0bd;
  font-size: 0.88rem;
}
.monday-fun-panel__empty-state code {
  padding: 2px 4px;
  border-radius: 3px;
  background: #252d39;
  color: var(--color-white);
}
.monday-fun-panel__empty-state button {
  min-height: 32px;
}
@media (max-width: 600px) {
  .monday-fun-panel {
    right: 10px;
    bottom: 10px;
    width: calc(100vw - 20px);
  }
}
</style>
