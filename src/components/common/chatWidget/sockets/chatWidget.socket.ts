import { computed, type Ref } from 'vue'

import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import type {
  ChatGroup,
  ChatGroupMessage,
  ChatUnreadCounts,
  PrivateChatMessage,
} from '@/types/chat/responses/chat.response.types'
import type { AppUser } from '@/types/globals/types/appUser.types'
import type { ChatGroupDeletedSocketEvent } from '@/types/chat/sockets/chat.socket.types'
import type { ChatWidgetRoom } from '../chatWidget.types'

type UseChatWidgetSocketOptions = {
  activeRoom: Ref<ChatWidgetRoom>
  isOpen: Ref<boolean>
  privateUnreadCounts: Ref<ChatUnreadCounts>
  groupUnreadCounts: Ref<ChatUnreadCounts>
  privateMessages: Ref<Record<number, PrivateChatMessage[]>>
  groupMessages: Ref<Record<string, ChatGroupMessage[]>>
  groups: Ref<ChatGroup[]>
  user: Ref<AppUser | null>
  markActiveRoomAsRead: () => Promise<void>
  scrollToBottom: () => Promise<void>
}

export const chatWidgetSocketEvents = {
  privateMessage: 'chat_private_message_created',
  groupMessage: 'chat_group_message_created',
  groupCreated: 'chat_group_created',
  groupUpdated: 'chat_group_updated',
  groupDeleted: 'chat_group_deleted',
} as const

export function useChatWidgetSocket({
  activeRoom,
  isOpen,
  privateUnreadCounts,
  groupUnreadCounts,
  privateMessages,
  groupMessages,
  groups,
  user,
  markActiveRoomAsRead,
  scrollToBottom,
}: UseChatWidgetSocketOptions): void {
  const activePrivatePartnerId = computed(() =>
    activeRoom.value?.type === 'private' ? activeRoom.value.id : null,
  )
  const activeGroupId = computed(() =>
    activeRoom.value?.type === 'group' ? activeRoom.value.id : null,
  )

  useSocketEvent<PrivateChatMessage>(chatWidgetSocketEvents.privateMessage, (message) => {
    const partnerId = getPrivatePartnerId(message, user.value)
    if (!partnerId) return

    privateMessages.value = {
      ...privateMessages.value,
      [partnerId]: upsertById(
        privateMessages.value[partnerId] || [],
        normalizePrivateMessage(message, user.value),
      ),
    }

    if (isOpen.value && activePrivatePartnerId.value === partnerId) {
      void markActiveRoomAsRead()
      void scrollToBottom()
      return
    }

    if (!isCurrentUserPrivateMessage(message, user.value)) {
      incrementUnread(privateUnreadCounts, String(partnerId))
    }
  })

  useSocketEvent<ChatGroupMessage>(chatWidgetSocketEvents.groupMessage, (message) => {
    groupMessages.value = {
      ...groupMessages.value,
      [message.groupId]: upsertById(
        groupMessages.value[message.groupId] || [],
        normalizeGroupMessage(message, user.value),
      ),
    }

    if (isOpen.value && activeGroupId.value === message.groupId) {
      void markActiveRoomAsRead()
      void scrollToBottom()
      return
    }

    if (!isCurrentUserGroupMessage(message, user.value)) {
      incrementUnread(groupUnreadCounts, message.groupId)
    }
  })

  useSocketEvent<ChatGroup>(chatWidgetSocketEvents.groupCreated, (group) => {
    if (!isUserGroupMember(group, user.value)) return

    groups.value = upsertGroup(groups.value, group)
  })

  useSocketEvent<ChatGroup>(chatWidgetSocketEvents.groupUpdated, (group) => {
    if (!isUserGroupMember(group, user.value)) {
      groups.value = groups.value.filter((item) => item.id !== group.id)
      return
    }

    groups.value = upsertGroup(groups.value, group)
  })

  useSocketEvent<ChatGroupDeletedSocketEvent>(chatWidgetSocketEvents.groupDeleted, ({ id }) => {
    groups.value = groups.value.filter((group) => group.id !== id)
    const { [id]: _removedCount, ...nextUnreadCounts } = groupUnreadCounts.value
    const { [id]: _removedMessages, ...nextMessages } = groupMessages.value

    groupUnreadCounts.value = nextUnreadCounts
    groupMessages.value = nextMessages
  })
}

export function normalizePrivateMessage(
  message: PrivateChatMessage,
  user: AppUser | null,
): PrivateChatMessage {
  return {
    ...message,
    isMine: isCurrentUserPrivateMessage(message, user),
  }
}

export function normalizeGroupMessage(
  message: ChatGroupMessage,
  user: AppUser | null,
): ChatGroupMessage {
  return {
    ...message,
    isMine: isCurrentUserGroupMessage(message, user),
  }
}

export function upsertById<TMessage extends { id: number; createdAt: string }>(
  messages: TMessage[],
  message: TMessage,
): TMessage[] {
  const existingMessage = messages.find((item) => item.id === message.id)
  const nextMessages = existingMessage
    ? messages.map((item) => (item.id === message.id ? message : item))
    : [...messages, message]

  return nextMessages.sort(
    (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt),
  )
}

export function getPrivatePartnerId(
  message: PrivateChatMessage,
  user: AppUser | null,
): number | null {
  if (!user) return null

  return message.senderId === user.id ? message.recipientId : message.senderId
}

function upsertGroup(groups: ChatGroup[], group: ChatGroup): ChatGroup[] {
  const nextGroups = groups.some((item) => item.id === group.id)
    ? groups.map((item) => (item.id === group.id ? group : item))
    : [...groups, group]

  return nextGroups.sort((left, right) => left.name.localeCompare(right.name, 'pl'))
}

function isUserGroupMember(group: ChatGroup, user: AppUser | null): boolean {
  return Boolean(user && group.members.some((member) => member.id === user.id))
}

function incrementUnread(unreadCounts: Ref<ChatUnreadCounts>, roomId: string): void {
  unreadCounts.value = {
    ...unreadCounts.value,
    [roomId]: (unreadCounts.value[roomId] || 0) + 1,
  }
}

function isCurrentUserPrivateMessage(message: PrivateChatMessage, user: AppUser | null): boolean {
  return Boolean(user && message.senderId === user.id)
}

function isCurrentUserGroupMessage(message: ChatGroupMessage, user: AppUser | null): boolean {
  return Boolean(user && message.userId === user.id)
}
