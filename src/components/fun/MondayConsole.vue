<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { authApiClient } from '@/api/auth/AuthApiClient'
import { ApiError } from '@/api/errors'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { appConfig } from '@/config/app.config'
import { administrationAccess } from '@/constants/access'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'

const props = defineProps<{ active: boolean }>()
const emit = defineEmits<{ close: [] }>()

type TerminalLine = {
  text: string
  type: 'command' | 'response'
}

const router = useRouter()
const authStore = useAuthStore()
const confirm = useAppConfirm()
const { canAccess } = useRequireAccess()
const command = ref('')
const commandInput = ref<HTMLInputElement | null>(null)
const output = ref<HTMLDivElement | null>(null)
const terminalLines = ref<TerminalLine[]>([
  { text: 'MONDAY FUN MODE v1.0', type: 'response' },
  { text: 'Wpisz help, aby zobaczyć komendy i skróty.', type: 'response' },
])
const history = ref<string[]>([])
const historyIndex = ref(0)
const commandDraft = ref('')
const isLoggingOutAll = ref(false)
const canOpenGames = computed(() => canAccess(administrationAccess.page))
const canLogoutAll = computed(() =>
  authStore.hasModuleAccess(modules.administration, accessLevels.manage),
)
const availableCommands = computed(() => [
  { name: 'help', description: 'Pokaż komendy i skróty. help <komenda> — opis komendy.' },
  ...(canOpenGames.value ? [{ name: 'games', description: 'Otwórz gry Easter Egg.' }] : []),
  ...(canLogoutAll.value
    ? [
        {
          name: 'logout-all',
          description: 'Wyloguj wszystkich, również siebie. Wymaga potwierdzenia.',
        },
      ]
    : []),
  { name: 'clear', description: 'Wyczyść ekran konsoli.' },
  { name: 'close', description: 'Zamknij konsolę.' },
])

function writeResponse(text: string): void {
  terminalLines.value.push({ text, type: 'response' })
}

function resetHistoryNavigation(): void {
  historyIndex.value = history.value.length
  commandDraft.value = command.value
}

function navigateHistory(direction: -1 | 1): void {
  if (history.value.length === 0) return

  if (historyIndex.value === history.value.length) commandDraft.value = command.value
  historyIndex.value = Math.max(0, Math.min(history.value.length, historyIndex.value + direction))
  command.value = history.value[historyIndex.value] ?? commandDraft.value
}

function completeCommand(event: KeyboardEvent): void {
  if (event.shiftKey) return

  const value = command.value.trimStart().toLowerCase()
  const isHelpArgument = value.startsWith('help ')
  const prefix = isHelpArgument ? value.slice(5).trimStart() : value
  const matches = availableCommands.value
    .map(({ name }) => name)
    .filter((name) => name.startsWith(prefix))
  if (matches.length === 0) return

  event.preventDefault()
  let completion = matches[0]!
  for (const match of matches.slice(1)) {
    while (!match.startsWith(completion)) completion = completion.slice(0, -1)
  }

  command.value = `${isHelpArgument ? 'help ' : ''}${completion}`
  resetHistoryNavigation()
  if (matches.length > 1) writeResponse(`Podpowiedzi: ${matches.join(', ')}`)
}

function submitCommand(): void {
  const input = command.value.trim()
  if (!input || isLoggingOutAll.value) return

  const value = input.toLowerCase()
  terminalLines.value.push({ text: `> ${input}`, type: 'command' })
  if (history.value.at(-1) !== input) {
    history.value.push(input)
    if (history.value.length > 100) history.value.shift()
  }
  command.value = ''
  resetHistoryNavigation()

  if (value === 'help') {
    for (const item of availableCommands.value) writeResponse(`${item.name} — ${item.description}`)
    writeResponse('↑ / ↓ — historia; Tab — uzupełnianie komend; Shift+Tab — poprzednie pole.')
    return
  }

  if (value.startsWith('help ')) {
    const name = value.slice(5).trim()
    const item = availableCommands.value.find((item) => item.name === name)
    writeResponse(
      item ? `${item.name} — ${item.description}` : `Brak dostępnej komendy „${name}”. Wpisz help.`,
    )
    return
  }

  if (value === 'logout-all') {
    if (!canLogoutAll.value) {
      writeResponse('Ta komenda wymaga uprawnienia Zarządzanie w module Administracja.')
      return
    }

    confirm.require({
      header: 'Wylogować wszystkich?',
      message:
        'Wszystkie sesje zostaną unieważnione, również Twoja. Każdy będzie musiał zalogować się ponownie.',
      acceptLabel: 'Wyloguj wszystkich',
      accept: logoutAll,
    })
    return
  }

  if (value === 'games') {
    if (!canOpenGames.value) {
      writeResponse('Ta komenda wymaga dostępu do panelu admina.')
      return
    }

    writeResponse('Uruchamiam Easter Egg…')
    emit('close')
    void router.push({ name: 'admin-easter-egg' })
    return
  }

  if (value === 'clear') {
    terminalLines.value = []
    return
  }

  if (value === 'close') {
    emit('close')
    return
  }

  writeResponse(`Nie znam komendy „${value}”. Wpisz help.`)
}

async function logoutAll(): Promise<void> {
  if (isLoggingOutAll.value) return

  isLoggingOutAll.value = true
  writeResponse('Wylogowywanie wszystkich użytkowników…')

  try {
    await authApiClient.logoutAll()
    authStore.clearUser()
    emit('close')
    await router.replace(appConfig.loginRoute)
  } catch (error) {
    writeResponse(
      error instanceof ApiError
        ? error.message
        : 'Nie udało się wylogować wszystkich użytkowników.',
    )
  } finally {
    isLoggingOutAll.value = false
  }
}

watch(
  () => props.active,
  (active) => {
    if (active) commandInput.value?.focus()
  },
  { flush: 'post' },
)

watch(
  () => terminalLines.value.length,
  () => {
    if (output.value) output.value.scrollTop = output.value.scrollHeight
  },
  { flush: 'post' },
)
</script>

<template>
  <section class="monday-console" role="tabpanel" aria-label="Terminal">
    <div ref="output" class="monday-console__output" aria-live="polite">
      <p v-for="(line, index) in terminalLines" :key="index" :class="`is-${line.type}`">
        {{ line.text }}
      </p>
    </div>
    <form class="monday-console__command" @submit.prevent="submitCommand">
      <input
        ref="commandInput"
        v-model="command"
        type="text"
        aria-label="Komenda konsoli"
        placeholder="Wpisz komendę…"
        autocomplete="off"
        spellcheck="false"
        :disabled="isLoggingOutAll"
        @input="resetHistoryNavigation"
        @keydown.up.prevent="navigateHistory(-1)"
        @keydown.down.prevent="navigateHistory(1)"
        @keydown.tab="completeCommand"
      />
      <button type="submit" :disabled="isLoggingOutAll">Enter</button>
    </form>
  </section>
</template>

<style scoped>
.monday-console {
  padding: 0 12px 12px;
}
.monday-console__output {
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
.monday-console__output p {
  margin: 0;
}
.monday-console__output .is-command {
  color: #d8e0eb;
}
.monday-console__command {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.monday-console__command input {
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
.monday-console__command input:focus {
  border-color: #5af0bd;
  outline: 0;
}
.monday-console__command button {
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
</style>
