import { computed, ref, type ComputedRef } from 'vue'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import type { ChatGroup, ChatUser } from '@/types/chat/responses/chat.response.types'

type UseChatWidgetGroupsOptions = {
  availableGroupMembers: ComputedRef<ChatUser[]>
  currentUserId: ComputedRef<number | null>
  openGroupConversation: (groupId: string) => Promise<void>
  removeGroup: (groupId: string) => void
  upsertGroup: (group: ChatGroup) => void
}

export function useChatWidgetGroups({
  availableGroupMembers,
  currentUserId,
  openGroupConversation,
  removeGroup,
  upsertGroup,
}: UseChatWidgetGroupsOptions) {
  const toast = useAppToast()
  const appConfirm = useAppConfirm()

  const groupDialogVisible = ref(false)
  const editedGroup = ref<ChatGroup | null>(null)
  const groupName = ref('')
  const groupMemberIds = ref<number[]>([])
  const isSavingGroup = ref(false)

  const groupDialogTitle = computed(() => (editedGroup.value ? 'Edytuj grupę' : 'Nowa grupa'))
  const canSaveGroup = computed(
    () => groupName.value.trim().length > 0 && groupMemberIds.value.length >= 2,
  )

  function openCreateGroupDialog(): void {
    editedGroup.value = null
    groupName.value = ''
    groupMemberIds.value = []
    groupDialogVisible.value = true
  }

  function openEditGroupDialog(group: ChatGroup): void {
    editedGroup.value = group
    groupName.value = group.name
    groupMemberIds.value = group.members
      .filter((member) => member.id !== currentUserId.value)
      .map((member) => member.id)
    groupDialogVisible.value = true
  }

  async function saveGroup(): Promise<void> {
    if (!canSaveGroup.value || isSavingGroup.value) return

    const memberIds = Array.from(
      new Set([...groupMemberIds.value, ...(currentUserId.value ? [currentUserId.value] : [])]),
    )
    isSavingGroup.value = true

    try {
      const input = {
        name: groupName.value.trim(),
        memberIds,
      }
      const group = editedGroup.value
        ? await chatApiClient.patchGroup(editedGroup.value.id, input)
        : await chatApiClient.createGroup(input)

      upsertGroup(group)
      groupDialogVisible.value = false
      await openGroupConversation(group.id)
    } finally {
      isSavingGroup.value = false
    }
  }

  function confirmDeleteGroup(group: ChatGroup): void {
    appConfirm.require({
      header: 'Usunąć grupę?',
      message: `Grupa "${group.name}" i jej historia zostaną usunięte.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await chatApiClient.deleteGroup(group.id)
        removeGroup(group.id)
        toast.success('Grupa usunięta')
      },
    })
  }

  function getUserDepartment(userId: number): string {
    return availableGroupMembers.value.find((item) => item.id === userId)?.department || 'Ogólny'
  }

  return {
    canSaveGroup,
    confirmDeleteGroup,
    getUserDepartment,
    groupDialogTitle,
    groupDialogVisible,
    groupMemberIds,
    groupName,
    isSavingGroup,
    openCreateGroupDialog,
    openEditGroupDialog,
    saveGroup,
  }
}
