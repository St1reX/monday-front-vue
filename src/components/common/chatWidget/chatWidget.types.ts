import type { ChatGroupMessage, PrivateChatMessage } from '@/types/chat/responses/chat.response.types'

export type ChatTab = 'private' | 'groups'

export type ChatWidgetRoom = { type: 'private'; id: number } | { type: 'group'; id: string } | null

export type ChatMessage = PrivateChatMessage | ChatGroupMessage
