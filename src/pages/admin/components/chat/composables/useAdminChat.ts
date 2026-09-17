import { computed, onMounted, ref } from 'vue'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import type { ChatGroup, ChatGroupMessage, ChatUser } from '@/types/chat/responses/chat.response.types'

type ChatGroupForm = {
  name: string
  memberIds: number[]
}

export function useAdminChat() {
  const toast = useAppToast()
  const appConfirm = useAppConfirm()

  const groups = ref<ChatGroup[]>([])
  const users = ref<ChatUser[]>([])
  const messages = ref<ChatGroupMessage[]>([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const loadFailed = ref(false)
  const groupDialogVisible = ref(false)
  const editedGroup = ref<ChatGroup | null>(null)
  const groupForm = ref<ChatGroupForm>({ name: '', memberIds: [] })

  const sortedUsers = computed(() =>
    [...users.value].sort((left, right) => left.username.localeCompare(right.username, 'pl')),
  )
  const isGroupFormValid = computed(
    () => groupForm.value.name.trim().length > 0 && groupForm.value.memberIds.length >= 3,
  )
  const messagesToday = computed(() =>
    messages.value.filter((message) => isToday(message.createdAt)).length,
  )
  const activeUsersToday = computed(
    () => new Set(messages.value.filter((message) => isToday(message.createdAt)).map((message) => message.userId)).size,
  )
  const averageMembers = computed(() => {
    if (!groups.value.length) return 0

    return Math.round(groups.value.reduce((sum, group) => sum + group.members.length, 0) / groups.value.length)
  })
  const lastMessageAt = computed(() => {
    const latestMessage = messages.value.reduce<ChatGroupMessage | null>((latest, message) => {
      if (!latest || new Date(message.createdAt) > new Date(latest.createdAt)) return message
      return latest
    }, null)

    return latestMessage ? formatDateTime(latestMessage.createdAt) : 'Brak wiadomości'
  })
  const userDepartments = computed(
    () => new Map(users.value.map((user) => [user.id, user.department || 'Bez działu'])),
  )

  async function loadData(): Promise<void> {
    isLoading.value = true
    loadFailed.value = false

    try {
      const [loadedGroups, loadedUsers] = await Promise.all([
        chatApiClient.getGroups(),
        chatApiClient.getUsers(),
      ])
      groups.value = loadedGroups
      users.value = loadedUsers

      const histories = await Promise.all(
        loadedGroups.map((group) => chatApiClient.getGroupMessages(group.id, { limit: 500 })),
      )
      messages.value = histories.flat()
    } catch {
      loadFailed.value = true
      messages.value = []
    } finally {
      isLoading.value = false
    }
  }

  function openCreateDialog(): void {
    editedGroup.value = null
    groupForm.value = { name: '', memberIds: [] }
    groupDialogVisible.value = true
  }

  function openEditDialog(group: ChatGroup): void {
    editedGroup.value = group
    groupForm.value = { name: group.name, memberIds: group.members.map((member) => member.id) }
    groupDialogVisible.value = true
  }

  async function saveGroup(): Promise<void> {
    if (!isGroupFormValid.value || isSaving.value) return

    isSaving.value = true
    try {
      const input = {
        name: groupForm.value.name.trim(),
        memberIds: [...new Set(groupForm.value.memberIds)],
      }
      if (editedGroup.value) {
        await chatApiClient.patchGroup(editedGroup.value.id, input)
        toast.success('Grupa zaktualizowana')
      } else {
        await chatApiClient.createGroup(input)
        toast.success('Grupa utworzona')
      }
      groupDialogVisible.value = false
      await loadData()
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeleteGroup(group: ChatGroup): void {
    appConfirm.require({
      header: 'Usuń grupę',
      message: `Czy na pewno usunąć grupę „${group.name}”? Tej operacji nie można cofnąć.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await chatApiClient.deleteGroup(group.id)
        toast.success('Grupa usunięta')
        await loadData()
      },
    })
  }

  function confirmClearHistory(group: ChatGroup): void {
    appConfirm.require({
      header: 'Wyczyść historię',
      message: `Usunąć wszystkie wiadomości w grupie „${group.name}”?`,
      acceptLabel: 'Wyczyść',
      accept: async () => {
        await chatApiClient.clearGroupHistory(group.id)
        toast.success('Historia grupy została wyczyszczona')
        await loadData()
      },
    })
  }

  onMounted(() => void loadData())

  return {
    activeUsersToday,
    averageMembers,
    confirmClearHistory,
    confirmDeleteGroup,
    editedGroup,
    groupDialogVisible,
    groupForm,
    groups,
    isGroupFormValid,
    isLoading,
    isSaving,
    lastMessageAt,
    loadData,
    loadFailed,
    messages,
    messagesToday,
    openCreateDialog,
    openEditDialog,
    saveGroup,
    sortedUsers,
    userDepartments,
  }
}

function isToday(value: string): boolean {
  const date = new Date(value)
  const today = new Date()
  return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate()
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}
