<script setup lang="ts">
import { ref, watch } from 'vue'
import ConsoleOutput from './ConsoleOutput.vue'
import { useConsoleCommands } from './useConsoleCommands'
import { useConsoleInput } from './useConsoleInput'
import type { ConsoleLine } from './console.types'

const props = defineProps<{ active: boolean }>()
const emit = defineEmits<{ close: [] }>()
const commandInput = ref<HTMLInputElement | null>(null)
const terminalLines = ref<ConsoleLine[]>([
  { text: 'Witaj w konsoli MONDAY', type: 'heading' },
  { text: 'Wpisz help, aby zobaczyć komendy i skróty.', type: 'muted' },
])

function writeResponse(text: string, type: ConsoleLine['type'] = 'response', label?: string): void {
  terminalLines.value.push({ text, type, label })
}

const { availableCommands, executeCommand, isExecutingCommand } = useConsoleCommands({
  writeResponse,
  clear: () => {
    terminalLines.value = []
  },
  close: () => emit('close'),
})
const { command, rememberCommand, resetHistoryNavigation, navigateHistory, completeCommand } =
  useConsoleInput(availableCommands, writeResponse)

function submitCommand(): void {
  const input = command.value.trim()
  if (!input || isExecutingCommand.value) return

  writeResponse(input, 'command')
  rememberCommand(input)
  executeCommand(input)
}

watch(
  () => props.active && !isExecutingCommand.value,
  (active) => {
    if (active) commandInput.value?.focus()
  },
  { flush: 'post' },
)
</script>

<template>
  <section class="monday-console" aria-label="Terminal">
    <ConsoleOutput :lines="terminalLines" />
    <form class="monday-console__command" @submit.prevent="submitCommand">
      <span class="monday-console__prompt" aria-hidden="true">❯</span>
      <input
        ref="commandInput"
        v-model="command"
        type="text"
        aria-label="Komenda konsoli"
        placeholder="Wpisz komendę lub help…"
        autocomplete="off"
        spellcheck="false"
        :disabled="isExecutingCommand"
        @input="resetHistoryNavigation"
        @keydown.up.prevent="navigateHistory(-1)"
        @keydown.down.prevent="navigateHistory(1)"
        @keydown.tab="completeCommand"
      />
      <button type="submit" :disabled="isExecutingCommand">
        {{ isExecutingCommand ? 'Wykonywanie…' : 'Wykonaj ↵' }}
      </button>
    </form>
    <footer class="monday-console__shortcuts">
      <span><kbd>↑</kbd> <kbd>↓</kbd> historia</span>
      <span><kbd>Tab</kbd> podpowiedzi</span>
      <span><kbd>help</kbd> lista komend</span>
    </footer>
  </section>
</template>

<style scoped>
.monday-console {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: 16px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.monday-console__prompt {
  color: #5af0bd;
  flex-shrink: 0;
}
.monday-console__command {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 12px;
  padding: 8px 10px 8px 16px;
  border: 1px solid #42536c;
  border-radius: var(--app-radius-sm);
  background: #141e2b;
}
.monday-console__command:focus-within {
  border-color: #5af0bd;
  box-shadow: 0 0 0 2px #5af0bd18;
}
.monday-console__command input {
  min-width: 0;
  flex: 1;
  height: 34px;
  border: 0;
  padding: 0;
  background: transparent;
  color: #f2f7ff;
  font: inherit;
  font-size: 0.85rem;
}
.monday-console__command input::placeholder {
  color: #93a6bf;
}
.monday-console__command input:focus {
  outline: 0;
}
.monday-console__command button {
  flex-shrink: 0;
  min-height: 34px;
  border: 1px solid #436658;
  border-radius: var(--app-radius-sm);
  padding: 0 14px;
  background: #1c3b32;
  color: #90f5d0;
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
}
.monday-console__command button:hover:not(:disabled) {
  background: #285141;
}
.monday-console__command button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.monday-console__shortcuts {
  display: flex;
  flex-wrap: wrap;
  flex-shrink: 0;
  gap: 8px 20px;
  color: #93a6bf;
  font-size: 0.7rem;
}
.monday-console__shortcuts kbd {
  color: #cbd8ea;
  font: inherit;
}
@media (max-width: 600px) {
  .monday-console {
    gap: 10px;
    padding: 10px;
  }
  .monday-console__command {
    gap: 8px;
    padding-left: 10px;
  }
  .monday-console__command button {
    padding: 0 8px;
  }
}
</style>
