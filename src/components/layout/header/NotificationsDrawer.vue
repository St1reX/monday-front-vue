<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, Bell, CheckCheck, CircleAlert, CircleCheck, CircleX, Inbox, Info, type LucideIcon } from '@lucide/vue'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Tag from 'primevue/tag'
import moment from '@/utils/date/formatDate'
import type { Notification, NotificationType } from '@/types/notifications/responses/notifications.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ notifications: Notification[]; isLoading: boolean }>()
const emit = defineEmits<{ markAllAsRead: []; open: [notification: Notification] }>()

const notificationIcons: Record<NotificationType, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: CircleAlert,
  error: CircleX,
}

const unreadLabel = computed(() => `${props.notifications.length} nowych`)

function getNotificationIcon(type: NotificationType): LucideIcon {
  return notificationIcons[type]
}

function formatNotificationTime(createdAt: string): string {
  const date = moment(createdAt)
  const differenceInMinutes = date.diff(moment(), 'minutes')

  if (differenceInMinutes > -60) return 'przed chwilą'
  if (differenceInMinutes > -1_440) return `dzisiaj, ${date.format('HH:mm')}`

  return date.format('D MMM, HH:mm')
}
</script>

<template>
  <Drawer v-model:visible="visible" position="right" class="notifications-drawer">
    <template #header>
      <div class="notifications-drawer__header">
        <span><Bell :size="20" /></span>
        <div><strong>Powiadomienia</strong><small>Nowe zdarzenia wymagające uwagi</small></div>
      </div>
    </template>

    <section class="notifications-drawer__content">
      <div class="notifications-drawer__toolbar">
        <div><strong>Nieodczytane</strong><Tag :value="unreadLabel" severity="secondary" rounded /></div>
        <Button type="button" label="Oznacz wszystkie" text :disabled="!notifications.length || isLoading" @click="emit('markAllAsRead')"><template #icon><CheckCheck :size="16" /></template></Button>
      </div>

      <div v-if="notifications.length" class="notifications-drawer__list">
        <button v-for="notification in notifications" :key="notification.id" class="notifications-drawer__item" :class="`notifications-drawer__item--${notification.type}`" type="button" @click="emit('open', notification)">
          <span class="notifications-drawer__item-icon"><component :is="getNotificationIcon(notification.type)" :size="18" /></span>
          <span class="notifications-drawer__item-content"><strong>{{ notification.title }}</strong><span>{{ notification.message }}</span><small>{{ formatNotificationTime(notification.createdAt) }} · Kliknij, aby oznaczyć jako przeczytane</small></span>
          <ArrowUpRight v-if="notification.link" class="notifications-drawer__item-link" :size="16" />
        </button>
      </div>

      <div v-else class="notifications-drawer__empty"><span><Inbox :size="34" /></span><strong>Wszystko przeczytane</strong><p>Nowe wiadomości, braki i zamówienia pojawią się tutaj.</p></div>
    </section>
  </Drawer>
</template>

<style scoped>
:global(.notifications-drawer) { width: min(520px, 100vw) !important; max-width: 100vw !important; }
.notifications-drawer__header { display: flex; align-items: center; gap: 11px; }
.notifications-drawer__header > span, .notifications-drawer__empty > span { display: grid; place-items: center; border-radius: var(--app-radius-md); background: var(--color-primary-50); color: var(--app-primary); }
.notifications-drawer__header > span { width: 40px; height: 40px; }
.notifications-drawer__header strong, .notifications-drawer__header small { display: block; }
.notifications-drawer__header strong { color: var(--app-text); font-size: 1rem; font-weight: 950; }
.notifications-drawer__header small { margin-top: 3px; color: var(--app-text-muted); font-size: .78rem; font-weight: 650; }
.notifications-drawer__content { display: grid; min-height: calc(100vh - 96px); gap: 18px; grid-template-rows: auto 1fr; }
.notifications-drawer__toolbar { display: grid; gap: 12px; padding: 2px 0 15px; border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent); }
.notifications-drawer__toolbar > div { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.notifications-drawer__toolbar strong { color: var(--app-text-soft); font-size: .8rem; font-weight: 850; }
.notifications-drawer__toolbar :deep(.p-button) { justify-content: center; }
.notifications-drawer__list { display: grid; align-content: start; gap: 10px; }
.notifications-drawer__item { position: relative; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: start; gap: 11px; overflow: hidden; padding: 14px; border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent); border-radius: var(--app-radius-lg); background: linear-gradient(135deg, color-mix(in srgb, var(--color-white) 98%, transparent), color-mix(in srgb, var(--color-neutral-50) 84%, transparent)); color: var(--app-text); cursor: pointer; text-align: left; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
.notifications-drawer__item::before { position: absolute; top: 0; bottom: 0; left: 0; width: 3px; background: var(--notification-color); content: ''; }
.notifications-drawer__item:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--notification-color) 38%, transparent); box-shadow: 0 10px 22px color-mix(in srgb, var(--app-primary) 8%, transparent); }
.notifications-drawer__item--info { --notification-color: var(--app-primary); }
.notifications-drawer__item--success { --notification-color: #16803c; }
.notifications-drawer__item--warning { --notification-color: #b65c0b; }
.notifications-drawer__item--error { --notification-color: var(--app-danger); }
.notifications-drawer__item-icon { width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--app-radius-md); background: color-mix(in srgb, var(--notification-color) 12%, var(--color-white)); color: var(--notification-color); }
.notifications-drawer__item-content { display: grid; min-width: 0; gap: 4px; }
.notifications-drawer__item-content strong { overflow: hidden; font-size: .9rem; font-weight: 900; line-height: 1.25; text-overflow: ellipsis; white-space: nowrap; }
.notifications-drawer__item-content > span { display: -webkit-box; overflow: hidden; color: var(--app-text-soft); font-size: .83rem; line-height: 1.42; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.notifications-drawer__item-content small { color: var(--app-text-muted); font-size: .72rem; font-weight: 700; }
.notifications-drawer__item-link { margin-top: 2px; color: var(--app-text-muted); }
.notifications-drawer__empty { display: grid; place-items: center; align-content: center; gap: 10px; padding: 42px 22px; border: 1px dashed color-mix(in srgb, var(--color-neutral-500) 28%, transparent); border-radius: var(--app-radius-lg); background: linear-gradient(135deg, color-mix(in srgb, var(--app-primary) 4%, transparent), color-mix(in srgb, var(--color-white) 94%, transparent)); text-align: center; }
.notifications-drawer__empty > span { width: 68px; height: 68px; border-radius: var(--app-radius-lg); }
.notifications-drawer__empty strong { color: var(--app-text); font-size: 1rem; font-weight: 950; }
.notifications-drawer__empty p { margin: 0; color: var(--app-text-muted); font-size: .86rem; font-weight: 650; line-height: 1.55; }
</style>
