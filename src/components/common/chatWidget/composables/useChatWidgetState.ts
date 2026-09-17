import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type {
  ChatGroup,
  ChatGroupMessage,
  ChatUnreadCounts,
  ChatUser,
  PrivateChatMessage,
} from '@/types/chat/responses/chat.response.types'
import type { ChatMessage, ChatTab, ChatWidgetRoom } from '../chatWidget.types'
import {
  normalizeGroupMessage,
  normalizePrivateMessage,
  upsertById,
  useChatWidgetSocket,
} from '../sockets/chatWidget.socket'

const chatStorageKeys = {
  open: 'global_chat_widget_open',
  activeTab: 'global_chat_widget_active_tab',
  activeRoomType: 'global_chat_widget_active_room_type',
  activeRoomId: 'global_chat_widget_active_room_id',
} as const

export function useChatWidgetState() {
  const authStore = useAuthStore()
  const { user } = storeToRefs(authStore)

  const isOpen = ref(false)
  const activeTab = ref<ChatTab>('private')
  const activeRoom = ref<ChatWidgetRoom>(null)
  const users = ref<ChatUser[]>([])
  const groups = ref<ChatGroup[]>([])
  const privateMessages = ref<Record<number, PrivateChatMessage[]>>({})
  const groupMessages = ref<Record<string, ChatGroupMessage[]>>({})
  const privateUnreadCounts = ref<ChatUnreadCounts>({})
  const groupUnreadCounts = ref<ChatUnreadCounts>({})
  const searchPhrase = ref('')
  const draft = ref('')
  const isLoadingInitialData = ref(false)
  const isLoadingMessages = ref(false)
  const isSending = ref(false)
  const error = ref<string | null>(null)
  const messagesContainer = ref<HTMLElement | null>(null)

  const canUseChat = computed(() => authStore.hasModuleAccess(modules.chat, accessLevels.read))
  const canWriteChat = computed(() => authStore.hasModuleAccess(modules.chat, accessLevels.write))
  const canManageChat = computed(() => authStore.hasModuleAccess(modules.chat, accessLevels.manage))
  const totalUnreadCount = computed(
    () => sumUnread(privateUnreadCounts.value) + sumUnread(groupUnreadCounts.value),
  )
  const currentUserId = computed(() => user.value?.id ?? null)
  const chatTitle = computed(() => {
    if (activeRoom.value?.type === 'private') {
      return getUserName(activeRoom.value.id)
    }

    if (activeRoom.value?.type === 'group') {
      return groups.value.find((group) => group.id === activeRoom.value?.id)?.name || 'Grupa'
    }

    return 'Czat firmowy'
  })
  const activeMessages = computed<ChatMessage[]>(() => {
    if (activeRoom.value?.type === 'private') {
      return privateMessages.value[activeRoom.value.id] || []
    }

    if (activeRoom.value?.type === 'group') {
      return groupMessages.value[activeRoom.value.id] || []
    }

    return []
  })
  const filteredUsers = computed(() => {
    const phrase = normalizeSearch(searchPhrase.value)

    return users.value
      .filter((item) => item.id !== currentUserId.value)
      .filter((item) => {
        if (!phrase) return true

        return normalizeSearch(`${item.username} ${item.department || ''}`).includes(phrase)
      })
      .sort((left, right) =>
        compareUnreadFirst(
          getPrivateUnreadCount(left.id),
          getPrivateUnreadCount(right.id),
          left.username,
          right.username,
        ),
      )
  })
  const filteredGroups = computed(() => {
    const phrase = normalizeSearch(searchPhrase.value)

    return groups.value
      .filter((group) => {
        if (!phrase) return true

        return normalizeSearch(
          `${group.name} ${group.members.map((member) => member.username).join(' ')}`,
        ).includes(phrase)
      })
      .sort((left, right) =>
        compareUnreadFirst(
          getGroupUnreadCount(left.id),
          getGroupUnreadCount(right.id),
          left.name,
          right.name,
        ),
      )
  })
  const availableGroupMembers = computed(() =>
    users.value
      .filter((item) => item.id !== currentUserId.value)
      .sort((left, right) => left.username.localeCompare(right.username, 'pl')),
  )
  const canSendMessage = computed(() =>
    Boolean(activeRoom.value && draft.value.trim() && !isSending.value),
  )

  watch(isOpen, (open) => {
    localStorage.setItem(chatStorageKeys.open, String(open))

    if (open && !isLoadingInitialData.value) {
      void loadInitialData()
      void markActiveRoomAsRead()
    }
  })

  watch(canUseChat, (hasAccess) => {
    if (hasAccess) {
      void loadInitialData()
      return
    }

    clearChatState()
  })

  watch(activeTab, (tab) => {
    localStorage.setItem(chatStorageKeys.activeTab, tab)
  })

  watch(
    activeRoom,
    (room) => {
      if (!room) {
        localStorage.removeItem(chatStorageKeys.activeRoomType)
        localStorage.removeItem(chatStorageKeys.activeRoomId)
        return
      }

      localStorage.setItem(chatStorageKeys.activeRoomType, room.type)
      localStorage.setItem(chatStorageKeys.activeRoomId, String(room.id))
    },
    { deep: true },
  )

  watch(activeMessages, () => {
    void scrollToBottom()
  })

  useChatWidgetSocket({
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
  })

  onMounted(() => {
    restoreChatState()

    if (canUseChat.value) {
      void loadInitialData()
    }
  })

  async function loadInitialData(): Promise<void> {
    if (!canUseChat.value) return

    isLoadingInitialData.value = true
    error.value = null

    try {
      const [loadedUsers, loadedGroups, loadedPrivateUnreadCounts, loadedGroupUnreadCounts] =
        await Promise.all([
          chatApiClient.getUsers(),
          chatApiClient.getGroups(),
          chatApiClient.getPrivateUnreadCounts(),
          chatApiClient.getGroupUnreadCounts(),
        ])

      users.value = loadedUsers
      groups.value = loadedGroups.filter((group) => isUserGroupMember(group, currentUserId.value))
      privateUnreadCounts.value = loadedPrivateUnreadCounts
      groupUnreadCounts.value = filterUnreadCountsForGroups(loadedGroupUnreadCounts, groups.value)
      restoreMissingRoom()
    } catch {
      error.value = 'Nie udało się pobrać danych czatu.'
    } finally {
      isLoadingInitialData.value = false
    }
  }

  async function openPrivateConversation(partnerId: number): Promise<void> {
    activeTab.value = 'private'
    activeRoom.value = { type: 'private', id: partnerId }
    await ensurePrivateMessagesLoaded(partnerId)
    await markActiveRoomAsRead()
  }

  async function openGroupConversation(groupId: string): Promise<void> {
    activeTab.value = 'groups'
    activeRoom.value = { type: 'group', id: groupId }
    await ensureGroupMessagesLoaded(groupId)
    await markActiveRoomAsRead()
  }

  async function ensurePrivateMessagesLoaded(partnerId: number): Promise<void> {
    if (privateMessages.value[partnerId]) {
      await scrollToBottom()
      return
    }

    await loadMessages(async () => {
      privateMessages.value = {
        ...privateMessages.value,
        [partnerId]: (await chatApiClient.getPrivateMessages(partnerId, { limit: 150 })).map(
          (message) => normalizePrivateMessage(message, user.value),
        ),
      }
    })
  }

  async function ensureGroupMessagesLoaded(groupId: string): Promise<void> {
    if (groupMessages.value[groupId]) {
      await scrollToBottom()
      return
    }

    await loadMessages(async () => {
      groupMessages.value = {
        ...groupMessages.value,
        [groupId]: (await chatApiClient.getGroupMessages(groupId, { limit: 150 })).map((message) =>
          normalizeGroupMessage(message, user.value),
        ),
      }
    })
  }

  async function loadMessages(loader: () => Promise<void>): Promise<void> {
    isLoadingMessages.value = true
    error.value = null

    try {
      await loader()
      await scrollToBottom()
    } catch {
      error.value = 'Nie udało się pobrać historii rozmowy.'
    } finally {
      isLoadingMessages.value = false
    }
  }

  async function sendMessage(): Promise<void> {
    const text = draft.value.trim()
    const room = activeRoom.value

    if (!room || !text || isSending.value) return

    isSending.value = true

    try {
      if (room.type === 'private') {
        const message = normalizePrivateMessage(
          await chatApiClient.createPrivateMessage(room.id, { text }),
          user.value,
        )
        privateMessages.value = {
          ...privateMessages.value,
          [room.id]: upsertById(privateMessages.value[room.id] || [], message),
        }
      } else {
        const message = normalizeGroupMessage(
          await chatApiClient.createGroupMessage(room.id, { text }),
          user.value,
        )
        groupMessages.value = {
          ...groupMessages.value,
          [room.id]: upsertById(groupMessages.value[room.id] || [], message),
        }
      }

      draft.value = ''
      await markActiveRoomAsRead()
      await scrollToBottom()
    } finally {
      isSending.value = false
    }
  }

  async function markActiveRoomAsRead(): Promise<void> {
    const room = activeRoom.value
    if (!room) return

    if (room.type === 'private') {
      privateUnreadCounts.value = { ...privateUnreadCounts.value, [room.id]: 0 }
      await chatApiClient.markPrivateConversationAsRead(room.id)
      return
    }

    groupUnreadCounts.value = { ...groupUnreadCounts.value, [room.id]: 0 }
    await chatApiClient.markGroupAsRead(room.id)
  }

  function upsertGroup(group: ChatGroup): void {
    if (!isUserGroupMember(group, currentUserId.value)) {
      groups.value = groups.value.filter((item) => item.id !== group.id)
      return
    }

    groups.value = groups.value.some((item) => item.id === group.id)
      ? groups.value.map((item) => (item.id === group.id ? group : item))
      : [...groups.value, group]
  }

  function removeGroup(groupId: string): void {
    groups.value = groups.value.filter((item) => item.id !== groupId)
    const { [groupId]: _removedCount, ...nextUnreadCounts } = groupUnreadCounts.value
    const { [groupId]: _removedMessages, ...nextMessages } = groupMessages.value

    groupUnreadCounts.value = nextUnreadCounts
    groupMessages.value = nextMessages

    if (activeRoom.value?.type === 'group' && activeRoom.value.id === groupId) {
      activeRoom.value = null
    }
  }

  function toggleChat(): void {
    isOpen.value = !isOpen.value
  }

  function closeConversation(): void {
    activeRoom.value = null
    draft.value = ''
  }

  async function scrollToBottom(): Promise<void> {
    await nextTick()
    if (!messagesContainer.value) return

    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }

  function restoreChatState(): void {
    isOpen.value = localStorage.getItem(chatStorageKeys.open) === 'true'

    const storedTab = localStorage.getItem(chatStorageKeys.activeTab)
    if (storedTab === 'private' || storedTab === 'groups') {
      activeTab.value = storedTab
    }

    const storedRoomType = localStorage.getItem(chatStorageKeys.activeRoomType)
    const storedRoomId = localStorage.getItem(chatStorageKeys.activeRoomId)
    if (storedRoomType === 'private' && storedRoomId && Number.isFinite(Number(storedRoomId))) {
      activeRoom.value = { type: 'private', id: Number(storedRoomId) }
    }
    if (storedRoomType === 'group' && storedRoomId) {
      activeRoom.value = { type: 'group', id: storedRoomId }
    }
  }

  function restoreMissingRoom(): void {
    const room = activeRoom.value
    if (!room) return

    if (room.type === 'private' && users.value.some((item) => item.id === room.id)) {
      void ensurePrivateMessagesLoaded(room.id)
      return
    }

    if (room.type === 'group' && groups.value.some((item) => item.id === room.id)) {
      void ensureGroupMessagesLoaded(room.id)
      return
    }

    activeRoom.value = null
  }

  function clearChatState(): void {
    activeRoom.value = null
    users.value = []
    groups.value = []
    privateMessages.value = {}
    groupMessages.value = {}
    privateUnreadCounts.value = {}
    groupUnreadCounts.value = {}
  }

  function getPrivateUnreadCount(userId: number): number {
    return privateUnreadCounts.value[String(userId)] || privateUnreadCounts.value[userId] || 0
  }

  function getGroupUnreadCount(groupId: string): number {
    return groupUnreadCounts.value[groupId] || 0
  }

  function getUserName(userId: number): string {
    return users.value.find((item) => item.id === userId)?.username || 'Użytkownik'
  }

  return {
    activeMessages,
    activeRoom,
    activeTab,
    availableGroupMembers,
    canManageChat,
    canSendMessage,
    canUseChat,
    canWriteChat,
    chatTitle,
    currentUserId,
    draft,
    error,
    filteredGroups,
    filteredUsers,
    getGroupUnreadCount,
    getPrivateUnreadCount,
    groupMessages,
    groupUnreadCounts,
    groups,
    isLoadingInitialData,
    isLoadingMessages,
    isOpen,
    isSending,
    messagesContainer,
    openGroupConversation,
    openPrivateConversation,
    privateMessages,
    privateUnreadCounts,
    removeGroup,
    searchPhrase,
    sendMessage,
    toggleChat,
    closeConversation,
    totalUnreadCount,
    upsertGroup,
    user,
    users,
  }
}

function filterUnreadCountsForGroups(
  unreadCounts: ChatUnreadCounts,
  groups: ChatGroup[],
): ChatUnreadCounts {
  const groupIds = new Set(groups.map((group) => group.id))

  return Object.fromEntries(
    Object.entries(unreadCounts).filter(([groupId]) => groupIds.has(groupId)),
  )
}

function isUserGroupMember(group: ChatGroup, userId: number | null): boolean {
  return Boolean(userId && group.members.some((member) => member.id === userId))
}

function sumUnread(unreadCounts: ChatUnreadCounts): number {
  return Object.values(unreadCounts).reduce((sum, count) => sum + count, 0)
}

function normalizeSearch(value: string): string {
  return value.trim().toLocaleLowerCase('pl')
}

function compareUnreadFirst(
  leftUnreadCount: number,
  rightUnreadCount: number,
  leftLabel: string,
  rightLabel: string,
): number {
  if (leftUnreadCount !== rightUnreadCount) {
    return rightUnreadCount - leftUnreadCount
  }

  return leftLabel.localeCompare(rightLabel, 'pl')
}
