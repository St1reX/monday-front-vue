<script setup lang="ts">
import {
  Bell,
  CheckCheck,
  Inbox,
} from '@lucide/vue'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Tag from 'primevue/tag'

const visible = defineModel<boolean>('visible', { required: true })
</script>

<template>
  <Drawer
    v-model:visible="visible"
    position="right"
    class="notifications-drawer"
  >
    <template #header>
      <div class="notifications-drawer__header">
        <span>
          <Bell :size="20" />
        </span>
        <div>
          <strong>Powiadomienia</strong>
          <small>Centrum zdarzeń systemu Monday</small>
        </div>
      </div>
    </template>

    <section class="notifications-drawer__content">
      <div class="notifications-drawer__toolbar">
        <Tag value="0 nowych" severity="secondary" rounded />
        <Button
          type="button"
          label="Oznacz jako przeczytane"
          text
          disabled
        >
          <template #icon>
            <CheckCheck :size="16" />
          </template>
        </Button>
      </div>

      <div class="notifications-drawer__empty">
        <span>
          <Inbox :size="34" />
        </span>
        <strong>Brak powiadomień</strong>
        <p>Gdy pojawią się nowe zdarzenia, zadania lub alerty, zobaczysz je w tym panelu.</p>
      </div>
    </section>
  </Drawer>
</template>

<style scoped>
.notifications-drawer {
  width: min(430px, 100vw) !important;
  max-width: 100vw;
}

.notifications-drawer__header {
  display: flex;
  align-items: center;
  gap: 11px;
}

.notifications-drawer__header > span {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.notifications-drawer__header strong,
.notifications-drawer__header small {
  display: block;
}

.notifications-drawer__header strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.notifications-drawer__header small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 650;
}

.notifications-drawer__content {
  width: 100%;
  overflow-x: hidden;
  min-height: calc(100vh - 96px);
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 18px;
}

.notifications-drawer__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 10px 0 14px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.16);
}

.notifications-drawer__toolbar :deep(.p-button) {
  max-width: 220px;
  white-space: normal;
}

.notifications-drawer__empty {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  padding: 42px 22px;
  border: 1px dashed rgba(126, 131, 153, 0.28);
  border-radius: 10px;
  background:
    linear-gradient(135deg, rgba(18, 31, 104, 0.04), rgba(255, 255, 255, 0.94)),
    var(--color-neutral-50);
  text-align: center;
}

.notifications-drawer__empty > span {
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.notifications-drawer__empty strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.notifications-drawer__empty p {
  max-width: 100%;
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 650;
  line-height: 1.55;
}
</style>
