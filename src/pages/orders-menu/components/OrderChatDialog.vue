<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { EllipsisVertical, MessageCircle, Send } from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import ContextMenu from 'primevue/contextmenu'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Textarea from 'primevue/textarea'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type { ChatOrderMessage } from '@/types/chat/types/chat.response.types'
import moment from '@/utils/formatDate'
import { getUserInitial } from '@/utils/stringUtils'
import {
  markOrderChatAsRead,
  normalizeMessage,
  upsertMessage,
  useOrderChatDialogSocket,
} from '../sockets/orderChat.socket'

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  orderId: string | null
  orderName: string
  departmentName: string
}>()

const emit = defineEmits<{
  read: [orderId: string]
}>()

const authStore = useAuthStore()
const toast = useAppToast()
const appConfirm = useAppConfirm()
const messages = ref<ChatOrderMessage[]>([])
const draft = ref('')
const isLoading = ref(false)
const isSending = ref(false)
const error = ref<string | null>(null)
const messagesContainer = ref<HTMLElement | null>(null)
const messageContextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
const contextMessage = ref<ChatOrderMessage | null>(null)
const { user } = storeToRefs(authStore)

const canManageChat = computed(() =>
  authStore.hasModuleAccess(modules.chat, accessLevels.manage),
)
const canSendMessage = computed(() => Boolean(draft.value.trim()) && !isSending.value)
const activePresenceOrderId = computed(() => (visible.value ? props.orderId : null))
const messageMenuItems = computed(() => [
  {
    label: 'Usuń wiadomość',
    icon: 'pi pi-trash',
    visible: Boolean(
      contextMessage.value &&
        canManageChat.value &&
        !contextMessage.value.deleted,
    ),
    command: () => {
      if (contextMessage.value) {
        confirmDeleteMessage(contextMessage.value)
      }
    },
  },
])

watch(
  () => [visible.value, props.orderId] as const,
  ([isVisible, orderId]) => {
    if (!isVisible || !orderId) return

    void openChat(orderId)
  },
  { immediate: true },
)

useSocketPresence('orders-menu', activePresenceOrderId)
useOrderChatDialogSocket({
  orderId: computed(() => props.orderId),
  messages,
  user,
  markAsRead,
  scrollToBottom,
})

async function openChat(orderId: string): Promise<void> {
  await loadMessages(orderId)
  await markAsRead(orderId)
}

async function loadMessages(orderId: string): Promise<void> {
  isLoading.value = true
  error.value = null

  try {
    messages.value = await chatApiClient.getOrderMessages(orderId, 150)
    messages.value = messages.value.map((message) => normalizeMessage(message, user.value))
    await scrollToBottom()
  } catch {
    error.value = 'Nie udało się pobrać historii czatu.'
  } finally {
    isLoading.value = false
  }
}

async function sendMessage(): Promise<void> {
  const orderId = props.orderId
  const text = draft.value.trim()

  if (!orderId || !text || isSending.value) {
    return
  }

  isSending.value = true

  try {
    const message = await chatApiClient.createOrderMessage(orderId, { text })
    upsertMessage(messages, normalizeMessage(message, user.value))
    draft.value = ''
    await markAsRead(orderId)
    await scrollToBottom()
  } finally {
    isSending.value = false
  }
}

function confirmDeleteMessage(message: ChatOrderMessage): void {
  if (!props.orderId || message.deleted || !canManageChat.value) {
    return
  }

  appConfirm.require({
    header: 'Usunąć wiadomość?',
    message: 'Wiadomość zostanie ukryta w czacie zamówienia.',
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteMessage(message)
    },
  })
}

async function deleteMessage(message: ChatOrderMessage): Promise<void> {
  if (!props.orderId) return

  const deletedMessage = await chatApiClient.deleteOrderMessage(props.orderId, message.id)
  upsertMessage(messages, normalizeMessage(deletedMessage, user.value))
  toast.success('Wiadomość usunięta')
}

function openMessageMenu(event: MouseEvent, message: ChatOrderMessage): void {
  if (!canManageChat.value || message.deleted) return

  contextMessage.value = message
  messageContextMenu.value?.show(event)
}

async function markAsRead(orderId: string): Promise<void> {
  await markOrderChatAsRead(orderId)
  emit('read', orderId)
}

async function scrollToBottom(): Promise<void> {
  await nextTick()
  if (!messagesContainer.value) return

  messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
}

function getMessageTime(message: ChatOrderMessage): string {
  return moment(message.createdAt).format('DD.MM.YYYY HH:mm')
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-chat-dialog"
    :style="{ width: 'min(960px, calc(100vw - 24px))' }"
  >
    <template #header>
      <div class="order-chat-dialog__header">
        <span class="order-chat-dialog__mark">
          <MessageCircle :size="20" />
        </span>
        <div>
          <strong>{{ orderName }}</strong>
          <span>{{ departmentName }}</span>
        </div>
      </div>
    </template>

    <div class="order-chat-dialog__body">
      <Message v-if="error" severity="error">{{ error }}</Message>
      <ContextMenu ref="messageContextMenu" :model="messageMenuItems" />

      <div ref="messagesContainer" class="order-chat-dialog__messages">
        <div v-if="isLoading" class="order-chat-dialog__state">
          <ProgressSpinner />
          <span>Ładuję rozmowę...</span>
        </div>

        <div v-else-if="messages.length === 0" class="order-chat-dialog__state">
          <MessageCircle :size="42" />
          <strong>Brak wiadomości</strong>
          <span>Rozmowa dla tego zamówienia jest jeszcze pusta.</span>
        </div>

        <template v-else>
          <article
            v-for="message in messages"
            :key="message.id"
            class="order-chat-message"
            :class="{ 'is-mine': message.isMine, 'is-deleted': message.deleted }"
            @contextmenu.prevent="openMessageMenu($event, message)"
          >
            <Avatar
              class="order-chat-message__avatar"
              :label="getUserInitial(message.username ?? '?')"
              shape="square"
            />

            <div class="order-chat-message__content">
              <div class="order-chat-message__meta">
                <strong>{{ message.username || 'Użytkownik' }}</strong>
                <span>{{ getMessageTime(message) }}</span>

                <Button
                  v-if="canManageChat && !message.deleted"
                  type="button"
                  text
                  rounded
                  title="Opcje wiadomości"
                  aria-label="Opcje wiadomości"
                  @click="openMessageMenu($event, message)"
                >
                  <EllipsisVertical :size="15" />
                </Button>
              </div>

              <p v-if="message.deleted">
                Wiadomość usunięta{{
                  message.deletedByName ? ` przez ${message.deletedByName}` : ''
                }}.
              </p>
              <p v-else>{{ message.text }}</p>
            </div>
          </article>
        </template>
      </div>

      <form class="order-chat-dialog__composer" @submit.prevent="sendMessage">
        <Textarea
          v-model="draft"
          rows="2"
          auto-resize
          placeholder="Napisz wiadomość..."
          @keydown.enter.exact.prevent="sendMessage"
        />
        <Button
          type="submit"
          :disabled="!canSendMessage"
          :loading="isSending"
          title="Wyślij"
          aria-label="Wyślij wiadomość"
        >
          <Send :size="18" />
        </Button>
      </form>
    </div>
  </Dialog>
</template>

<style scoped>
.order-chat-dialog__header {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.order-chat-dialog__mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-chat-dialog__header div {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.order-chat-dialog__header strong {
  overflow: hidden;
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-chat-dialog__header span {
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.order-chat-dialog__body {
  display: grid;
  gap: 14px;
}

.order-chat-dialog__messages {
  height: min(58vh, 560px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-chat-dialog__state {
  min-height: 260px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.order-chat-dialog__state strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-chat-message {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  max-width: 82%;
}

.order-chat-message.is-mine {
  grid-template-columns: minmax(0, 1fr) 36px;
  align-self: flex-end;
}

.order-chat-message.is-mine .order-chat-message__avatar {
  grid-column: 2;
  grid-row: 1;
}

.order-chat-message.is-mine .order-chat-message__content {
  grid-column: 1;
  grid-row: 1;
  background: var(--app-primary);
  color: var(--color-white);
}

.order-chat-message__avatar {
  width: 36px;
  height: 36px;
  border-radius: var(--app-radius);
  background: var(--color-neutral-200);
  color: var(--app-text-soft);
  font-weight: 950;
}

.order-chat-message__content {
  display: grid;
  gap: 7px;
  padding: 10px 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 8px 20px rgba(18, 31, 104, 0.06);
}

.order-chat-message__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  color: inherit;
  opacity: 0.78;
  font-size: 0.72rem;
  font-weight: 800;
}

.order-chat-message__meta strong {
  font-size: 0.78rem;
  font-weight: 950;
}

.order-chat-message__meta :deep(.p-button) {
  width: 28px;
  height: 28px;
  margin-left: auto;
}

.order-chat-message p {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 0.92rem;
  line-height: 1.5;
}

.order-chat-message.is-deleted {
  opacity: 0.62;
}

.order-chat-dialog__composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 48px;
  gap: 10px;
  align-items: end;
}

.order-chat-dialog__composer :deep(textarea) {
  width: 100%;
  max-height: 128px;
  resize: none;
}

.order-chat-dialog__composer :deep(.p-button) {
  width: 48px;
  height: 48px;
}

@media (max-width: 640px) {
  .order-chat-message {
    max-width: 96%;
  }

  .order-chat-dialog__messages {
    height: 58vh;
    padding: 10px;
  }
}
</style>
