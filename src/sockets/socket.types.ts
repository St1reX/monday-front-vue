import type { Socket } from 'socket.io-client'

import type { presenceActions } from './socket.constants'

export type PresenceAction = (typeof presenceActions)[keyof typeof presenceActions]

export type PresenceUpdate = {
  action?: PresenceAction
  page?: string
  tab?: string
  clientId?: string
}

export type SocketPresence = {
  page: string
  tab: string
  clientId: string | null
  updatedAt: number
}

export type PresenceAcknowledge = {
  success: boolean
  presence: SocketPresence | null
}

export type AppSocket = Socket
export type SocketEventHandler<TPayload = unknown> = (payload: TPayload) => void
