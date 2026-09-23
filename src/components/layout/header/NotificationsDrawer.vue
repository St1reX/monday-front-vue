<script setup lang="ts">
import { computed } from 'vue'
import { Bell, CheckCheck, Inbox } from '@lucide/vue'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Tag from 'primevue/tag'
import type { Notification } from '@/types/notifications/responses/notifications.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{ notifications: Notification[]; isLoading: boolean }>()
const emit = defineEmits<{ markAllAsRead: []; open: [notification: Notification] }>()
const unreadLabel = computed(() => `${props.notifications.length} nowych`)
</script>

<template>
  <Drawer v-model:visible="visible" position="right" class="notifications-drawer">
    <template #header>
      <div class="notifications-drawer__header"><span><Bell :size="20" /></span><div><strong>Powiadomienia</strong><small>Centrum zdarzeń systemu Monday</small></div></div>
    </template>
    <section class="notifications-drawer__content">
      <div class="notifications-drawer__toolbar">
        <Tag :value="unreadLabel" severity="secondary" rounded />
        <Button type="button" label="Oznacz jako przeczytane" text :disabled="!notifications.length || isLoading" @click="emit('markAllAsRead')"><template #icon><CheckCheck :size="16" /></template></Button>
      </div>
      <div v-if="notifications.length" class="notifications-drawer__list">
        <button v-for="notification in notifications" :key="notification.id" class="notifications-drawer__item" type="button" @click="emit('open', notification)">
          <strong>{{ notification.title }}</strong><span>{{ notification.message }}</span><small>{{ new Date(notification.createdAt).toLocaleString('pl-PL') }}</small>
        </button>
      </div>
      <div v-else class="notifications-drawer__empty"><span><Inbox :size="34" /></span><strong>Brak powiadomień</strong><p>Gdy pojawią się nowe zdarzenia, zadania lub alerty, zobaczysz je w tym panelu.</p></div>
    </section>
  </Drawer>
</template>

<style scoped>
.notifications-drawer { width: min(430px, 100vw) !important; max-width: 100vw; }
.notifications-drawer__header { display: flex; align-items: center; gap: 11px; }
.notifications-drawer__header > span, .notifications-drawer__empty > span { display: grid; place-items: center; border-radius: 9px; background: var(--color-primary-50); color: var(--app-primary); }
.notifications-drawer__header > span { width: 40px; height: 40px; }
.notifications-drawer__header strong, .notifications-drawer__header small { display: block; }
.notifications-drawer__header strong { color: var(--app-text); font-size: 1rem; font-weight: 950; }
.notifications-drawer__header small, .notifications-drawer__item small { color: var(--app-text-muted); font-size: .78rem; font-weight: 650; }
.notifications-drawer__content { width: 100%; min-height: calc(100vh - 96px); display: grid; grid-template-rows: auto 1fr; gap: 18px; }
.notifications-drawer__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0 14px; border-bottom: 1px solid rgba(126, 131, 153, .16); }
.notifications-drawer__list { display: grid; align-content: start; gap: 8px; }
.notifications-drawer__item { display: grid; gap: 5px; padding: 13px; border: 1px solid rgba(126, 131, 153, .2); border-radius: 9px; background: var(--color-white); color: var(--app-text); cursor: pointer; text-align: left; }
.notifications-drawer__item:hover { border-color: rgba(18, 31, 104, .3); background: var(--color-primary-50); }
.notifications-drawer__item strong { font-size: .9rem; font-weight: 900; }
.notifications-drawer__item span { color: var(--app-text-soft); font-size: .84rem; line-height: 1.45; }
.notifications-drawer__empty { display: grid; place-items: center; align-content: center; gap: 10px; padding: 42px 22px; border: 1px dashed rgba(126, 131, 153, .28); border-radius: 10px; background: var(--color-neutral-50); text-align: center; }
.notifications-drawer__empty > span { width: 68px; height: 68px; border-radius: 14px; }
.notifications-drawer__empty strong { color: var(--app-text); font-size: 1rem; font-weight: 950; }
.notifications-drawer__empty p { margin: 0; color: var(--app-text-muted); font-size: .86rem; font-weight: 650; line-height: 1.55; }
</style>
