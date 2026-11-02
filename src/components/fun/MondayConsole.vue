<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { authApiClient } from '@/api/auth/AuthApiClient'
import { ApiError } from '@/api/errors'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { appConfig } from '@/config/app.config'
import { administrationAccess } from '@/constants/access'
import { accessLevels, accessLevelLabels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'

const props = defineProps<{ active: boolean }>()
const emit = defineEmits<{ close: [] }>()

type TerminalLine = {
  text: string
  type: 'command' | 'response' | 'heading' | 'muted' | 'error'
  label?: string
}

const router = useRouter()
const authStore = useAuthStore()
const confirm = useAppConfirm()
const { canAccess } = useRequireAccess()
const command = ref('')
const commandInput = ref<HTMLInputElement | null>(null)
const output = ref<HTMLDivElement | null>(null)
const terminalLines = ref<TerminalLine[]>([
  { text: 'Witaj w konsoli MONDAY', type: 'heading' },
  { text: 'Wpisz help, aby zobaczyć komendy i skróty.', type: 'muted' },
])
const history = ref<string[]>([])
const historyIndex = ref(0)
const commandDraft = ref('')
const isLoggingOutAll = ref(false)
const isLoggingOutUser = ref(false)
const isLoadingOnlineUsers = ref(false)
const isExecutingCommand = computed(
  () => isLoggingOutAll.value || isLoggingOutUser.value || isLoadingOnlineUsers.value,
)
const canOpenGames = computed(() => canAccess(administrationAccess.page))
const canManageAdministration = computed(() =>
  authStore.hasModuleAccess(modules.administration, accessLevels.manage),
)
const availableCommands = computed(() => [
  { name: 'help', description: 'Pokaż komendy i skróty. help <komenda> — opis komendy.' },
  { name: 'whoami', description: 'Pokaż swoje ID, login, rolę i uprawnienia.' },
  ...(canOpenGames.value ? [{ name: 'games', description: 'Otwórz gry Easter Egg.' }] : []),
  ...(canManageAdministration.value
    ? [
        {
          name: 'users-online',
          description: 'Pokaż użytkowników z aktywnym połączeniem i liczbę ich połączeń.',
        },
        {
          name: 'logout-all',
          description: 'Wyloguj wszystkich, również siebie. Wymaga potwierdzenia.',
        },
        {
          name: 'logout-user',
          description:
            'logout-user <id> — wyloguj użytkownika ze wszystkich urządzeń, np. logout-user 12. ID znajdziesz przez users-online. Wymaga potwierdzenia.',
        },
      ]
    : []),
  { name: 'clear', description: 'Wyczyść ekran konsoli.' },
  { name: 'close', description: 'Zamknij konsolę.' },
])

function writeResponse(
  text: string,
  type: TerminalLine['type'] = 'response',
  label?: string,
): void {
  terminalLines.value.push({ text, type, label })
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
  if (matches.length > 1) writeResponse(matches.join(' · '), 'muted', 'Podpowiedzi')
}

function submitCommand(): void {
  const input = command.value.trim()
  if (!input || isExecutingCommand.value) return

  const value = input.toLowerCase()
  terminalLines.value.push({ text: input, type: 'command' })
  if (history.value.at(-1) !== input) {
    history.value.push(input)
    if (history.value.length > 100) history.value.shift()
  }
  command.value = ''
  resetHistoryNavigation()

  if (value === 'help') {
    writeResponse('Dostępne komendy', 'heading')
    for (const item of availableCommands.value)
      writeResponse(item.description, 'response', item.name)
    writeResponse('↑ / ↓ — historia; Tab — uzupełnianie; Shift+Tab — poprzednie pole.', 'muted')
    return
  }

  if (value.startsWith('help ')) {
    const name = value.slice(5).trim()
    const item = availableCommands.value.find((item) => item.name === name)
    if (item) writeResponse(item.description, 'response', item.name)
    else writeResponse(`Brak dostępnej komendy „${name}”. Wpisz help.`, 'error')
    return
  }

  if (value === 'whoami') {
    const user = authStore.user
    if (!user) {
      writeResponse('Nie jesteś zalogowany.', 'error')
      return
    }

    writeResponse('Twoje konto', 'heading')
    writeResponse(user.username, 'response', 'Użytkownik')
    writeResponse(String(user.id), 'response', 'ID')
    writeResponse(user.role?.name ?? 'Brak', 'response', 'Rola')
    writeResponse(
      user.access.departments.map((department) => department.departmentName).join(', ') || 'Brak',
      'response',
      'Działy',
    )
    writeResponse('Uprawnienia do modułów', 'heading')
    for (const module of user.access.modules) {
      writeResponse(accessLevelLabels[module.accessLevel], 'response', module.moduleName)
    }
    if (user.access.modules.length === 0) writeResponse('Brak')
    return
  }

  if (value === 'users-online') {
    if (!canManageAdministration.value) {
      writeResponse('Ta komenda wymaga uprawnienia Zarządzanie w module Administracja.', 'error')
      return
    }

    void showOnlineUsers()
    return
  }

  if (/^logout-user(?:\s|$)/.test(value)) {
    if (!canManageAdministration.value) {
      writeResponse('Ta komenda wymaga uprawnienia Zarządzanie w module Administracja.', 'error')
      return
    }

    const parts = value.split(/\s+/)
    const userId = Number(parts[1])
    if (
      parts.length !== 2 ||
      !/^\d+$/.test(parts[1] ?? '') ||
      !Number.isInteger(userId) ||
      userId < 1 ||
      userId > 2147483647
    ) {
      writeResponse(
        'Użycie: logout-user <id>, np. logout-user 12. ID musi być dodatnią liczbą całkowitą.',
        'error',
      )
      return
    }

    confirm.require({
      header: 'Wylogować użytkownika?',
      message: `Wszystkie sesje użytkownika o ID ${userId} zostaną unieważnione.${userId === authStore.user?.id ? ' To Twoje konto — również zostaniesz wylogowany.' : ''}`,
      acceptLabel: 'Wyloguj użytkownika',
      accept: () => logoutUser(userId),
    })
    return
  }

  if (value === 'logout-all') {
    if (!canManageAdministration.value) {
      writeResponse('Ta komenda wymaga uprawnienia Zarządzanie w module Administracja.', 'error')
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
      writeResponse('Ta komenda wymaga dostępu do panelu admina.', 'error')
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

  writeResponse(`Nie znam komendy „${value}”. Wpisz help.`, 'error')
}

async function showOnlineUsers(): Promise<void> {
  isLoadingOnlineUsers.value = true
  writeResponse('Pobieranie użytkowników online…', 'muted')

  try {
    const users = await authApiClient.getOnlineUsers()
    writeResponse(`Użytkownicy online · ${users.length}`, 'heading')
    if (users.length === 0) writeResponse('Brak użytkowników z aktywnym połączeniem.', 'muted')
    for (const user of users) {
      writeResponse(
        `ID: ${user.id} · połączenia: ${user.connectionsCount}`,
        'response',
        user.username,
      )
    }
  } catch (error) {
    writeResponse(
      error instanceof ApiError ? error.message : 'Nie udało się pobrać użytkowników online.',
      'error',
    )
  } finally {
    isLoadingOnlineUsers.value = false
  }
}

async function logoutUser(userId: number): Promise<void> {
  if (isExecutingCommand.value) return

  const isCurrentUser = userId === authStore.user?.id
  isLoggingOutUser.value = true
  writeResponse(`Wylogowywanie użytkownika o ID ${userId}…`, 'muted')

  try {
    await authApiClient.logoutUser(userId)
    writeResponse(`Wszystkie sesje użytkownika o ID ${userId} zostały unieważnione.`)
    if (isCurrentUser) {
      authStore.clearUser()
      emit('close')
      await router.replace(appConfig.loginRoute)
    }
  } catch (error) {
    writeResponse(
      error instanceof ApiError ? error.message : 'Nie udało się wylogować użytkownika.',
      'error',
    )
  } finally {
    isLoggingOutUser.value = false
  }
}

async function logoutAll(): Promise<void> {
  if (isExecutingCommand.value) return

  isLoggingOutAll.value = true
  writeResponse('Wylogowywanie wszystkich użytkowników…', 'muted')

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
      'error',
    )
  } finally {
    isLoggingOutAll.value = false
  }
}

watch(
  () => props.active && !isExecutingCommand.value,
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
  <section class="monday-console" aria-label="Terminal">
    <div
      ref="output"
      class="monday-console__output"
      role="log"
      aria-label="Wyniki poleceń"
      tabindex="0"
    >
      <p
        v-for="(line, index) in terminalLines"
        :key="index"
        class="monday-console__line"
        :class="[`is-${line.type}`, { 'has-label': line.label }]"
      >
        <span v-if="line.type === 'command'" class="monday-console__prompt" aria-hidden="true"
          >❯</span
        >
        <span
          v-else-if="line.type === 'error'"
          class="monday-console__error-mark"
          aria-hidden="true"
          >!</span
        >
        <span v-if="line.label" class="monday-console__label">{{ line.label }}</span>
        <span>{{ line.text }}</span>
      </p>
    </div>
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
  border-radius: 0 6px 6px 0;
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
  border-radius: 6px;
  background: #2b1923;
  color: #ffb1bb;
}
.monday-console__error-mark {
  font-weight: 700;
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
  border-radius: 6px;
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
  .monday-console__output {
    padding: 12px;
    font-size: 0.78rem;
  }
  .monday-console__line.has-label {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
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
