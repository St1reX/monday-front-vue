import { io, type ManagerOptions, type SocketOptions } from 'socket.io-client'

import { appConfig } from '@/config/app.config'
import { presenceActions, presenceSocketEvents } from './socket.constants'
import type {
  AppSocket,
  PresenceAcknowledge,
  PresenceUpdate,
  SocketEventHandler,
} from './socket.types'

type SocketClientOptions = Partial<ManagerOptions & SocketOptions>

export class SocketClient {
  private socket: AppSocket | null = null
  private readonly clientId = crypto.randomUUID()

  connect(options: SocketClientOptions = {}): AppSocket {
    if (this.socket) {
      if (!this.socket.connected) {
        this.socket.connect()
      }

      return this.socket
    }

    this.socket = io(appConfig.socketUrl, {
      path: '/socket.io/',
      withCredentials: true,
      autoConnect: true,
      transports: ['websocket', 'polling'],
      ...options,
    })

    return this.socket
  }

  disconnect(): void {
    this.socket?.disconnect()
    this.socket = null
  }

  getSocket(): AppSocket {
    return this.connect()
  }

  isConnected(): boolean {
    return Boolean(this.socket?.connected)
  }

  getClientId(): string {
    return this.clientId
  }

  on<TPayload = unknown>(eventName: string, handler: SocketEventHandler<TPayload>): () => void {
    const socket = this.getSocket()
    const listener = (payload: TPayload) => handler(payload)

    socket.on(eventName, listener)

    return () => socket.off(eventName, listener)
  }

  enterPresence(page: string, tab: string): Promise<PresenceAcknowledge> {
    return this.emitPresence(presenceSocketEvents.update, {
      action: presenceActions.enter,
      page,
      tab,
      clientId: this.clientId,
    })
  }

  leavePresence(page?: string, tab?: string): Promise<PresenceAcknowledge> {
    return this.emitPresence(presenceSocketEvents.update, {
      action: presenceActions.leave,
      page,
      tab,
      clientId: this.clientId,
    })
  }

  subscribePresence(page: string, tab: string): Promise<PresenceAcknowledge> {
    return this.emitPresence(presenceSocketEvents.subscribe, {
      action: presenceActions.enter,
      page,
      tab,
      clientId: this.clientId,
    })
  }

  private emitPresence(eventName: string, presence: PresenceUpdate): Promise<PresenceAcknowledge> {
    const socket = this.getSocket()

    return new Promise((resolve) => {
      socket.emit(eventName, presence, (result: PresenceAcknowledge) => {
        resolve(result)
      })
    })
  }
}

export const socketClient = new SocketClient()
