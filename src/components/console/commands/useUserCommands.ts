import { useRouter } from 'vue-router'
import { authApiClient } from '@/api/auth/AuthApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { appConfig } from '@/config/app.config'
import { accessLevelLabels } from '@/constants/accessLevels'
import { useAuthStore } from '@/stores/auth.store'
import type { ConsoleCommandContext } from '../console.types'
import type { AppUser } from '@/types/globals/types/appUser.types'

export function useUserCommands({ writeResponse, runAsync, close }: ConsoleCommandContext) {
  const router = useRouter()
  const authStore = useAuthStore()
  const confirm = useAppConfirm()

  function showCurrentUser(): void {
    const user = authStore.user
    if (!user) {
      writeResponse('Nie jesteś zalogowany.', 'error')
      return
    }

    writeUser(user, 'Twoje konto')
  }

  function showUser(args: string[]): void {
    const userId = parseUserId(args, 'user')
    if (userId === null) return

    void runAsync(async () => {
      writeResponse(`Pobieranie użytkownika o ID ${userId}…`, 'muted')
      const user = await authApiClient.getUser(userId)
      writeUser(user, 'Dane użytkownika')
    }, 'Nie udało się pobrać danych użytkownika.')
  }

  function writeUser(user: AppUser, heading: string): void {
    writeResponse(heading, 'heading')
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
  }

  function showOnlineUsers(): void {
    void runAsync(async () => {
      writeResponse('Pobieranie użytkowników online…', 'muted')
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
    }, 'Nie udało się pobrać użytkowników online.')
  }

  function parseUserId(args: string[], command: 'user' | 'logout-user'): number | null {
    const userId = Number(args[0])
    if (
      args.length !== 1 ||
      !/^\d+$/.test(args[0] ?? '') ||
      !Number.isInteger(userId) ||
      userId < 1 ||
      userId > 2147483647
    ) {
      writeResponse(
        `Użycie: ${command} <id>, np. ${command} 12. ID musi być dodatnią liczbą całkowitą.`,
        'error',
      )
      return null
    }

    return userId
  }

  function confirmLogoutUser(args: string[]): void {
    const userId = parseUserId(args, 'logout-user')
    if (userId === null) return

    confirm.require({
      header: 'Wylogować użytkownika?',
      message: `Wszystkie sesje użytkownika o ID ${userId} zostaną unieważnione.${userId === authStore.user?.id ? ' To Twoje konto — również zostaniesz wylogowany.' : ''}`,
      acceptLabel: 'Wyloguj użytkownika',
      accept: () =>
        runAsync(async () => {
          const isCurrentUser = userId === authStore.user?.id
          writeResponse(`Wylogowywanie użytkownika o ID ${userId}…`, 'muted')
          await authApiClient.logoutUser(userId)
          writeResponse(`Wszystkie sesje użytkownika o ID ${userId} zostały unieważnione.`)
          if (isCurrentUser) {
            authStore.clearUser()
            close()
            await router.replace(appConfig.loginRoute)
          }
        }, 'Nie udało się wylogować użytkownika.'),
    })
  }

  function confirmLogoutAll(): void {
    confirm.require({
      header: 'Wylogować wszystkich?',
      message:
        'Wszystkie sesje zostaną unieważnione, również Twoja. Każdy będzie musiał zalogować się ponownie.',
      acceptLabel: 'Wyloguj wszystkich',
      accept: () =>
        runAsync(async () => {
          writeResponse('Wylogowywanie wszystkich użytkowników…', 'muted')
          await authApiClient.logoutAll()
          authStore.clearUser()
          close()
          await router.replace(appConfig.loginRoute)
        }, 'Nie udało się wylogować wszystkich użytkowników.'),
    })
  }

  return { showCurrentUser, showUser, showOnlineUsers, confirmLogoutUser, confirmLogoutAll }
}
