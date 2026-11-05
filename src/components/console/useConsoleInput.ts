import { ref, type ComputedRef } from 'vue'
import type { ConsoleCommand, WriteConsoleResponse } from './console.types'

export function useConsoleInput(
  availableCommands: ComputedRef<ConsoleCommand[]>,
  writeResponse: WriteConsoleResponse,
) {
  const command = ref('')
  const history = ref<string[]>([])
  const historyIndex = ref(0)
  const commandDraft = ref('')

  function rememberCommand(input: string): void {
    if (history.value.at(-1) !== input) {
      history.value.push(input)
      if (history.value.length > 100) history.value.shift()
    }
    command.value = ''
    resetHistoryNavigation()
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

  return { command, rememberCommand, resetHistoryNavigation, navigateHistory, completeCommand }
}
