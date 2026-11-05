import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/api/errors'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import { useHealthCommand } from './commands/useHealthCommand'
import { useUserCommands } from './commands/useUserCommands'
import { useDailyMemeCommand } from './commands/useDailyMemeCommand'
import type { ConsoleActions, ConsoleCommand, ConsoleCommandContext } from './console.types'

export function useConsoleCommands(actions: ConsoleActions) {
  const router = useRouter()
  const authStore = useAuthStore()
  const isExecutingCommand = ref(false)
  const { writeResponse } = actions
  const context: ConsoleCommandContext = { ...actions, runAsync }
  const { showHealth } = useHealthCommand(context)
  const { uploadDailyMeme } = useDailyMemeCommand(context)
  const { showCurrentUser, showUser, showOnlineUsers, confirmLogoutUser, confirmLogoutAll } =
    useUserCommands(context)
  const canManageAdministration = computed(() =>
    authStore.hasModuleAccess(modules.administration, accessLevels.manage),
  )

  const commands: ConsoleCommand[] = [
    {
      name: 'upload daily meme',
      description: 'Wybierz PNG/JPEG/GIF do 20 MB i dodaj do puli memów losowanych o 20:10.',
      adminOnly: true,
      execute: uploadDailyMeme,
    },
    {
      name: 'help',
      description: 'Pokaż komendy i skróty. help <komenda> — opis komendy.',
      acceptsArguments: true,
      execute: showHelp,
    },
    {
      name: 'whoami',
      description: 'Pokaż swoje ID, login, rolę i uprawnienia.',
      execute: showCurrentUser,
    },
    {
      name: 'user',
      description: 'user <id> — pokaż login, rolę, działy i uprawnienia użytkownika, np. user 12.',
      adminOnly: true,
      acceptsArguments: true,
      execute: showUser,
    },
    {
      name: 'games',
      description: 'Otwórz gry Easter Egg.',
      adminOnly: true,
      execute: () => {
        writeResponse('Uruchamiam Easter Egg…')
        actions.close()
        void router.push({ name: 'admin-easter-egg' })
      },
    },
    {
      name: 'health',
      description: 'Sprawdź bazę, Redis, Socket.IO i czas działania serwera.',
      adminOnly: true,
      execute: showHealth,
    },
    {
      name: 'users-online',
      description: 'Pokaż użytkowników z aktywnym połączeniem i liczbę ich połączeń.',
      adminOnly: true,
      execute: showOnlineUsers,
    },
    {
      name: 'logout-all',
      description: 'Wyloguj wszystkich, również siebie. Wymaga potwierdzenia.',
      adminOnly: true,
      execute: confirmLogoutAll,
    },
    {
      name: 'logout-user',
      description:
        'logout-user <id> — wyloguj użytkownika ze wszystkich urządzeń, np. logout-user 12. ID znajdziesz przez users-online. Wymaga potwierdzenia.',
      adminOnly: true,
      acceptsArguments: true,
      execute: confirmLogoutUser,
    },
    { name: 'clear', description: 'Wyczyść ekran konsoli.', execute: actions.clear },
    { name: 'close', description: 'Zamknij konsolę.', execute: actions.close },
  ]
  const availableCommands = computed(() =>
    commands.filter((command) => !command.adminOnly || canManageAdministration.value),
  )

  function showHelp(args: string[]): void {
    if (args.length === 0) {
      writeResponse('Dostępne komendy', 'heading')
      for (const command of availableCommands.value) {
        writeResponse(command.description, 'response', command.name)
      }
      writeResponse('↑ / ↓ — historia; Tab — uzupełnianie; Shift+Tab — poprzednie pole.', 'muted')
      return
    }

    const name = args.join(' ').toLowerCase()
    const command = availableCommands.value.find((command) => command.name === name)
    if (command) writeResponse(command.description, 'response', command.name)
    else writeResponse(`Brak dostępnej komendy „${name}”. Wpisz help.`, 'error')
  }

  function executeCommand(input: string): void {
    if (isExecutingCommand.value) return

    const parts = input.trim().split(/\s+/)
    const normalized = parts.join(' ').toLowerCase()
    const command = commands
      .filter((command) => normalized === command.name || normalized.startsWith(`${command.name} `))
      .sort((first, second) => second.name.length - first.name.length)[0]
    const args = command ? parts.slice(command.name.split(' ').length) : []
    if (!command || (!command.acceptsArguments && args.length > 0)) {
      writeResponse(`Nie znam komendy „${input}”. Wpisz help.`, 'error')
      return
    }
    if (command.adminOnly && !canManageAdministration.value) {
      writeResponse('Ta komenda wymaga uprawnienia Zarządzanie w module Administracja.', 'error')
      return
    }

    command.execute(args)
  }

  async function runAsync(action: () => Promise<void>, errorMessage: string): Promise<void> {
    if (isExecutingCommand.value) return

    isExecutingCommand.value = true
    try {
      await action()
    } catch (error) {
      writeResponse(error instanceof ApiError ? error.message : errorMessage, 'error')
    } finally {
      isExecutingCommand.value = false
    }
  }

  return { availableCommands, executeCommand, isExecutingCommand }
}
