<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'

import { announcementSocketEvents } from '@/sockets/announcements/announcementsSocketEvents.const'
import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import type { Announcement } from '@/types/announcements/responses/announcements.response.types'
import {
  getPlainTextFromHtml,
  sanitizeAnnouncementContent,
} from '@/pages/announcements/utils/announcementUtils'

const unreadAnnouncements = ref<Announcement[]>([])
const isMarkingAsRead = ref(false)
const errorMessage = ref<string | null>(null)
const remainingSeconds = ref(0)
let cooldownInterval: ReturnType<typeof window.setInterval> | undefined

const currentAnnouncement = computed(() => unreadAnnouncements.value[0] ?? null)
const isReadAvailable = computed(() => remainingSeconds.value === 0)
const readButtonLabel = computed(() =>
  isReadAvailable.value
    ? 'Oznacz jako przeczytane'
    : `Oznacz jako przeczytane (${remainingSeconds.value} s)`,
)

onMounted(() => {
  void loadUnreadAnnouncements()
})

onBeforeUnmount(() => {
  clearCooldown()
})

useSocketEvent<{ announcementId: number }>(announcementSocketEvents.created, () => {
  void loadUnreadAnnouncements()
})

watch(
  () => currentAnnouncement.value?.id ?? null,
  (announcementId) => {
    if (!announcementId || !currentAnnouncement.value) {
      clearCooldown()
      return
    }

    startCooldown(currentAnnouncement.value)
  },
)

async function loadUnreadAnnouncements(): Promise<void> {
  try {
    unreadAnnouncements.value = await announcementsApiClient.getUnreadAnnouncements()
  } catch {
    errorMessage.value = 'Nie udało się pobrać nieodczytanych ogłoszeń.'
  }
}

async function markCurrentAnnouncementAsRead(): Promise<void> {
  const announcement = currentAnnouncement.value
  if (!announcement || !isReadAvailable.value || isMarkingAsRead.value) return

  isMarkingAsRead.value = true
  errorMessage.value = null

  try {
    await announcementsApiClient.markAsRead(announcement.id)
    unreadAnnouncements.value = unreadAnnouncements.value.filter(({ id }) => id !== announcement.id)
  } catch {
    errorMessage.value = 'Nie udało się oznaczyć ogłoszenia jako przeczytane.'
  } finally {
    isMarkingAsRead.value = false
  }
}

function startCooldown(announcement: Announcement): void {
  clearCooldown()
  remainingSeconds.value = getReadCooldownSeconds(announcement.content)

  cooldownInterval = window.setInterval(() => {
    remainingSeconds.value = Math.max(0, remainingSeconds.value - 1)

    if (remainingSeconds.value === 0) {
      clearCooldown()
    }
  }, 1_000)
}

function clearCooldown(): void {
  if (cooldownInterval) {
    window.clearInterval(cooldownInterval)
    cooldownInterval = undefined
  }

  remainingSeconds.value = 0
}

function getReadCooldownSeconds(content: string): number {
  const characterCount = getPlainTextFromHtml(sanitizeAnnouncementContent(content)).length

  return Math.min(60, Math.max(3, Math.ceil(characterCount / 20)))
}
</script>

<template>
  <Dialog
    :visible="Boolean(currentAnnouncement)"
    modal
    :closable="false"
    :close-on-escape="false"
    :dismissable-mask="false"
    :draggable="false"
    class="unread-announcements-dialog"
  >
    <template #header>
      <div class="unread-announcements-dialog__header">
        <span>Nowe ogłoszenie</span>
        <small v-if="unreadAnnouncements.length > 1">
          {{ unreadAnnouncements.length }} czekają na odczyt
        </small>
      </div>
    </template>

    <section v-if="currentAnnouncement" class="unread-announcements-dialog__content">
      <h2>{{ currentAnnouncement.title }}</h2>
      <div
        class="unread-announcements-dialog__body"
        v-html="sanitizeAnnouncementContent(currentAnnouncement.content)"
      />

      <Message v-if="errorMessage" severity="error">{{ errorMessage }}</Message>

      <Button
        type="button"
        :label="readButtonLabel"
        :disabled="!isReadAvailable"
        :loading="isMarkingAsRead"
        @click="markCurrentAnnouncementAsRead"
      />
    </section>
  </Dialog>
</template>

<style scoped>
.unread-announcements-dialog__header {
  display: grid;
  gap: 3px;
}

.unread-announcements-dialog__header span {
  color: var(--app-primary);
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.unread-announcements-dialog__header small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.unread-announcements-dialog__content {
  width: min(680px, 82vw);
  display: grid;
  gap: 20px;
}

.unread-announcements-dialog__content h2 {
  margin: 0;
  color: var(--app-text);
  font-size: clamp(1.35rem, 3vw, 2rem);
  font-weight: 950;
}

.unread-announcements-dialog__body {
  max-height: min(50vh, 480px);
  overflow-y: auto;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--color-primary-900) 12%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
  color: var(--app-text-soft);
  line-height: 1.65;
}

.unread-announcements-dialog__body :deep(p:first-child) {
  margin-top: 0;
}

.unread-announcements-dialog__body :deep(p:last-child) {
  margin-bottom: 0;
}

.unread-announcements-dialog__content > :deep(.p-button) {
  justify-self: end;
}

@media (max-width: 560px) {
  .unread-announcements-dialog__content {
    width: min(100%, 86vw);
  }

  .unread-announcements-dialog__content > :deep(.p-button) {
    width: 100%;
  }
}
</style>
