<script setup lang="ts">
import {
  ChevronDown,
  Edit3,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
  UserRound,
  UsersRound,
  X,
} from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Badge from 'primevue/badge'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import Textarea from 'primevue/textarea'

import moment from '@/utils/formatDate'
import { getUserInitial } from '@/utils/stringUtils'
import type { ChatMessage } from './chatWidget.types'
import { useChatWidgetGroups } from './composables/useChatWidgetGroups'
import { useChatWidgetState } from './composables/useChatWidgetState'

const chat = useChatWidgetState()
const groupDialog = useChatWidgetGroups({
  availableGroupMembers: chat.availableGroupMembers,
  currentUserId: chat.currentUserId,
  openGroupConversation: chat.openGroupConversation,
  removeGroup: chat.removeGroup,
  upsertGroup: chat.upsertGroup,
})

function getMessageAuthor(message: ChatMessage): string {
  if ('senderName' in message) {
    return message.senderName || 'Użytkownik'
  }

  return message.username || 'Użytkownik'
}

function getMessageTime(message: ChatMessage): string {
  return moment(message.createdAt).format('DD.MM.YYYY HH:mm')
}
</script>

<template>
  <aside v-if="chat.canUseChat.value" class="chat-widget">
    <section v-if="chat.isOpen.value" class="chat-widget__panel" aria-label="Czat firmowy">
      <header class="chat-widget__header">
        <div class="chat-widget__title">
          <span class="chat-widget__title-icon">
            <MessageCircle :size="20" />
          </span>
          <div>
            <strong>{{ chat.chatTitle.value }}</strong>
            <span>{{ chat.activeRoom.value ? 'Rozmowa' : 'Kontakty i grupy' }}</span>
          </div>
        </div>

        <div class="chat-widget__header-actions">
          <Button
            v-if="chat.activeRoom.value"
            type="button"
            text
            rounded
            title="Wróć do listy"
            aria-label="Wróć do listy"
            @click="chat.closeConversation"
          >
            <X :size="17" />
          </Button>
          <Button
            type="button"
            text
            rounded
            title="Zwiń"
            aria-label="Zwiń czat"
            @click="chat.toggleChat"
          >
            <ChevronDown :size="18" />
          </Button>
        </div>
      </header>

      <Message v-if="chat.error.value" severity="error" size="small">
        {{ chat.error.value }}
      </Message>

      <template v-if="!chat.activeRoom.value">
        <div class="chat-widget__tabs" role="tablist">
          <button
            type="button"
            :class="{ 'is-active': chat.activeTab.value === 'private' }"
            @click="chat.activeTab.value = 'private'"
          >
            <UserRound :size="16" />
            Prywatne
          </button>
          <button
            type="button"
            :class="{ 'is-active': chat.activeTab.value === 'groups' }"
            @click="chat.activeTab.value = 'groups'"
          >
            <UsersRound :size="16" />
            Grupy
          </button>
        </div>

        <div class="chat-widget__search">
          <Search :size="16" />
          <InputText v-model="chat.searchPhrase.value" placeholder="Szukaj..." />
        </div>

        <div v-if="chat.isLoadingInitialData.value" class="chat-widget__state">
          <ProgressSpinner />
          <span>Ładuję czat...</span>
        </div>

        <div v-else-if="chat.activeTab.value === 'private'" class="chat-widget__list">
          <button
            v-for="chatUser in chat.filteredUsers.value"
            :key="chatUser.id"
            type="button"
            class="chat-widget-contact"
            @click="chat.openPrivateConversation(chatUser.id)"
          >
            <Avatar :label="getUserInitial(chatUser.username)" shape="square" />
            <span>
              <strong>{{ chatUser.username }}</strong>
              <small>{{ chatUser.department || 'Ogólny' }}</small>
            </span>
            <Badge
              v-if="chat.getPrivateUnreadCount(chatUser.id)"
              class="chat-widget__badge"
              severity="danger"
              :value="chat.getPrivateUnreadCount(chatUser.id)"
            />
          </button>

          <div v-if="chat.filteredUsers.value.length === 0" class="chat-widget__empty">
            <UserRound :size="34" />
            <span>Brak kontaktów</span>
          </div>
        </div>

        <div v-else class="chat-widget__list">
          <Button
            v-if="chat.canWriteChat.value"
            type="button"
            class="chat-widget__new-group"
            severity="secondary"
            @click="groupDialog.openCreateGroupDialog"
          >
            <Plus :size="16" />
            Nowa grupa
          </Button>

          <article
            v-for="group in chat.filteredGroups.value"
            :key="group.id"
            class="chat-widget-group"
          >
            <button
              type="button"
              class="chat-widget-group__main"
              @click="chat.openGroupConversation(group.id)"
            >
              <Avatar :label="getUserInitial(group.name)" shape="square" />
              <span>
                <strong>{{ group.name }}</strong>
                <small>{{ group.members.length }} uczestników</small>
              </span>
              <Badge
                v-if="chat.getGroupUnreadCount(group.id)"
                class="chat-widget__badge"
                severity="danger"
                :value="chat.getGroupUnreadCount(group.id)"
              />
            </button>
            <div v-if="chat.canManageChat.value" class="chat-widget-group__actions">
              <Button
                type="button"
                text
                rounded
                title="Edytuj grupę"
                aria-label="Edytuj grupę"
                @click="groupDialog.openEditGroupDialog(group)"
              >
                <Edit3 :size="15" />
              </Button>
              <Button
                type="button"
                text
                rounded
                severity="danger"
                title="Usuń grupę"
                aria-label="Usuń grupę"
                @click="groupDialog.confirmDeleteGroup(group)"
              >
                <Trash2 :size="15" />
              </Button>
            </div>
          </article>

          <div v-if="chat.filteredGroups.value.length === 0" class="chat-widget__empty">
            <UsersRound :size="34" />
            <span>Brak grup</span>
          </div>
        </div>
      </template>

      <template v-else>
        <div
          :ref="(element) => (chat.messagesContainer.value = element as HTMLElement | null)"
          class="chat-widget__messages"
        >
          <div v-if="chat.isLoadingMessages.value" class="chat-widget__state">
            <ProgressSpinner />
            <span>Ładuję rozmowę...</span>
          </div>

          <div
            v-else-if="chat.activeMessages.value.length === 0"
            class="chat-widget__empty chat-widget__empty--messages"
          >
            <MessageSquare :size="38" />
            <span>Brak wiadomości</span>
          </div>

          <template v-else>
            <article
              v-for="message in chat.activeMessages.value"
              :key="`${chat.activeRoom.value?.type}-${message.id}`"
              class="chat-widget-message"
              :class="{ 'is-mine': message.isMine }"
            >
              <Avatar :label="getUserInitial(getMessageAuthor(message))" shape="square" />
              <div class="chat-widget-message__bubble">
                <div class="chat-widget-message__meta">
                  <strong>{{ getMessageAuthor(message) }}</strong>
                  <span>{{ getMessageTime(message) }}</span>
                </div>
                <p>{{ message.text }}</p>
              </div>
            </article>
          </template>
        </div>

        <form class="chat-widget__composer" @submit.prevent="chat.sendMessage">
          <Textarea
            v-model="chat.draft.value"
            rows="1"
            auto-resize
            :disabled="!chat.canWriteChat.value"
            placeholder="Napisz wiadomość..."
            @keydown.enter.exact.prevent="chat.sendMessage"
          />
          <Button
            type="submit"
            :disabled="!chat.canSendMessage.value || !chat.canWriteChat.value"
            :loading="chat.isSending.value"
            title="Wyślij"
            aria-label="Wyślij wiadomość"
          >
            <Send :size="17" />
          </Button>
        </form>
      </template>
    </section>

    <button
      type="button"
      class="chat-widget__bubble"
      aria-label="Otwórz czat"
      @click="chat.toggleChat"
    >
      <MessageCircle :size="24" />
      <Badge
        v-if="chat.totalUnreadCount.value"
        severity="danger"
        :value="chat.totalUnreadCount.value > 99 ? '99+' : chat.totalUnreadCount.value"
      />
    </button>

    <Dialog
      v-model:visible="groupDialog.groupDialogVisible.value"
      modal
      :draggable="false"
      :header="groupDialog.groupDialogTitle.value"
      class="chat-widget-group-dialog"
      :style="{ width: 'min(520px, calc(100vw - 24px))' }"
    >
      <form class="chat-widget-group-form" @submit.prevent="groupDialog.saveGroup">
        <label>
          <span>Nazwa grupy</span>
          <InputText v-model="groupDialog.groupName.value" autofocus />
        </label>
        <label>
          <span>Uczestnicy</span>
          <MultiSelect
            v-model="groupDialog.groupMemberIds.value"
            :options="chat.availableGroupMembers.value"
            option-label="username"
            option-value="id"
            display="chip"
            filter
            placeholder="Wybierz co najmniej 2 osoby"
          >
            <template #option="{ option }">
              <div class="chat-widget-member-option">
                <strong>{{ option.username }}</strong>
                <small>{{ groupDialog.getUserDepartment(option.id) }}</small>
              </div>
            </template>
          </MultiSelect>
        </label>

        <div class="chat-widget-group-form__actions">
          <Button
            type="button"
            severity="secondary"
            outlined
            @click="groupDialog.groupDialogVisible.value = false"
          >
            Anuluj
          </Button>
          <Button
            type="submit"
            :disabled="!groupDialog.canSaveGroup.value"
            :loading="groupDialog.isSavingGroup.value"
          >
            Zapisz
          </Button>
        </div>
      </form>
    </Dialog>
  </aside>
</template>

<style scoped>
.chat-widget {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 900;
  display: grid;
  justify-items: end;
  gap: 12px;
  pointer-events: none;
}

.chat-widget__panel,
.chat-widget__bubble {
  pointer-events: auto;
}

.chat-widget__panel {
  width: min(420px, calc(100vw - 32px));
  height: min(650px, calc(100vh - 116px));
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  border: 1px solid rgba(18, 31, 104, 0.12);
  border-radius: var(--app-radius);
  background: var(--app-surface);
  box-shadow: 0 24px 70px rgba(21, 23, 33, 0.22);
}

.chat-widget__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 0;
}

.chat-widget__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.chat-widget__title-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.chat-widget__title div {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.chat-widget__title strong,
.chat-widget-contact strong,
.chat-widget-group strong {
  overflow: hidden;
  color: var(--app-text);
  font-size: 0.92rem;
  font-weight: 950;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-widget__title span,
.chat-widget-contact small,
.chat-widget-group small {
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-widget__header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.chat-widget__tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 0 0 auto;
  gap: 6px;
  padding: 0 14px;
}

.chat-widget__tabs button {
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 850;
}

.chat-widget__tabs button.is-active {
  border-color: var(--color-primary-200);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.chat-widget__search {
  position: relative;
  flex: 0 0 auto;
  margin: 0 14px;
  color: var(--app-text-muted);
}

.chat-widget__search svg {
  position: absolute;
  left: 13px;
  top: 50%;
  z-index: 1;
  transform: translateY(-50%);
  pointer-events: none;
}

.chat-widget__search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 38px;
}

.chat-widget__list,
.chat-widget__messages {
  min-height: 0;
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 0 14px 14px;
}

.chat-widget__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-widget-contact,
.chat-widget-group {
  min-height: 58px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 8px 18px rgba(18, 31, 104, 0.05);
}

.chat-widget-contact,
.chat-widget-group__main {
  width: 100%;
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 9px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

.chat-widget-contact span,
.chat-widget-group span {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.chat-widget-contact :deep(.p-avatar),
.chat-widget-group :deep(.p-avatar),
.chat-widget-message :deep(.p-avatar) {
  width: 38px;
  height: 38px;
  border-radius: var(--app-radius);
  background: var(--color-neutral-200);
  color: var(--app-text-soft);
  font-weight: 950;
}

.chat-widget-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
}

.chat-widget-group__actions {
  display: flex;
  align-items: center;
  padding-right: 6px;
}

.chat-widget__new-group {
  width: 100%;
  justify-content: center;
}

.chat-widget__badge {
  min-width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  justify-self: end;
  flex: 0 0 auto;
  padding: 0 7px;
  border-radius: 999px;
  line-height: 1;
}

.chat-widget__state,
.chat-widget__empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 800;
  text-align: center;
}

.chat-widget__empty--messages {
  min-height: 360px;
}

.chat-widget__messages {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: linear-gradient(180deg, rgba(247, 248, 251, 0.88), rgba(238, 240, 245, 0.65));
}

.chat-widget-message {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  gap: 9px;
  align-items: start;
  max-width: 88%;
}

.chat-widget-message.is-mine {
  grid-template-columns: minmax(0, 1fr) 38px;
  align-self: flex-end;
}

.chat-widget-message.is-mine :deep(.p-avatar) {
  grid-column: 2;
  grid-row: 1;
}

.chat-widget-message.is-mine .chat-widget-message__bubble {
  grid-column: 1;
  grid-row: 1;
  border-color: var(--app-primary);
  background: var(--app-primary);
  color: var(--color-white);
}

.chat-widget-message__bubble {
  min-width: 0;
  display: grid;
  gap: 7px;
  padding: 9px 11px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 8px 18px rgba(18, 31, 104, 0.06);
}

.chat-widget-message__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  color: inherit;
  opacity: 0.72;
  font-size: 0.7rem;
  font-weight: 800;
}

.chat-widget-message__meta strong {
  font-weight: 950;
}

.chat-widget-message p {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 0.9rem;
  line-height: 1.45;
}

.chat-widget__composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 44px;
  flex: 0 0 auto;
  gap: 8px;
  padding: 12px 14px 14px;
  border-top: 1px solid var(--app-border);
  background: var(--app-surface);
}

.chat-widget__composer :deep(textarea) {
  width: 100%;
  max-height: 104px;
  resize: none;
}

.chat-widget__composer :deep(.p-button) {
  width: 44px;
  height: 44px;
}

.chat-widget__bubble {
  position: relative;
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--app-primary);
  color: var(--color-white);
  box-shadow: 0 18px 38px rgba(18, 31, 104, 0.35);
  cursor: pointer;
}

.chat-widget__bubble :deep(.p-badge) {
  position: absolute;
  top: -5px;
  right: -4px;
}

.chat-widget-group-form {
  display: grid;
  gap: 16px;
}

.chat-widget-group-form label {
  display: grid;
  gap: 7px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.chat-widget-group-form :deep(.p-inputtext),
.chat-widget-group-form :deep(.p-multiselect) {
  width: 100%;
}

.chat-widget-group-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.chat-widget-member-option {
  display: grid;
  gap: 2px;
}

.chat-widget-member-option strong {
  color: var(--app-text);
  font-size: 0.86rem;
}

.chat-widget-member-option small {
  color: var(--app-text-muted);
  font-size: 0.74rem;
}

@media (max-width: 640px) {
  .chat-widget {
    right: 12px;
    bottom: 12px;
  }

  .chat-widget__panel {
    width: calc(100vw - 24px);
    height: calc(100vh - 88px);
  }
}
</style>
