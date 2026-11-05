export type ConsoleLine = {
  text: string
  type: 'command' | 'response' | 'heading' | 'muted' | 'error'
  label?: string
}

export type WriteConsoleResponse = (
  text: string,
  type?: ConsoleLine['type'],
  label?: string,
) => void

export type ConsoleActions = {
  writeResponse: WriteConsoleResponse
  clear: () => void
  close: () => void
}

export type ConsoleCommandContext = ConsoleActions & {
  runAsync: (action: () => Promise<void>, errorMessage: string) => Promise<void>
}

export type ConsoleCommand = {
  name: string
  description: string
  adminOnly?: boolean
  acceptsArguments?: boolean
  execute: (args: string[]) => void
}
