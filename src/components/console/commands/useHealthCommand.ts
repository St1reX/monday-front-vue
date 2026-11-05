import { healthApiClient } from '@/api/health/HealthApiClient'
import { socketClient } from '@/sockets/SocketClient'
import type { ConsoleCommandContext } from '../console.types'

export function useHealthCommand({ writeResponse, runAsync }: ConsoleCommandContext) {
  function showHealth(): void {
    void runAsync(async () => {
      writeResponse('Sprawdzanie stanu usług…', 'muted')
      const health = await healthApiClient.getStatus()
      writeResponse('Stan usług', 'heading')
      writeResponse(
        health.status === 'ok' ? 'Wszystkie usługi działają' : 'Wykryto problem z usługami',
        health.status === 'ok' ? 'response' : 'error',
      )
      const labels = { database: 'Baza danych', redis: 'Redis', socketIo: 'Serwer Socket.IO' }
      for (const key of ['database', 'redis', 'socketIo'] as const) {
        const isOk = health.components[key] === 'ok'
        writeResponse(isOk ? 'OK' : 'Niedostępny', isOk ? 'response' : 'error', labels[key])
      }
      const socketConnected = socketClient.isConnected()
      writeResponse(
        socketConnected ? 'Połączono' : 'Brak połączenia',
        socketConnected ? 'response' : 'error',
        'Socket tej karty',
      )
      const seconds = health.uptimeSeconds
      writeResponse(
        `${Math.floor(seconds / 86400)} d ${Math.floor((seconds % 86400) / 3600)} h ${Math.floor((seconds % 3600) / 60)} min ${seconds % 60} s`,
        'response',
        'Czas działania',
      )
      writeResponse(new Date(health.checkedAt).toLocaleString('pl-PL'), 'muted', 'Sprawdzono')
    }, 'Nie udało się pobrać stanu usług.')
  }

  return { showHealth }
}
