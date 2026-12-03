<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { TriangleAlert } from '@lucide/vue'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'

import { authSocketEvents } from '@/sockets/auth/authSocketEvents.const'
import AppLayout from '@/layouts/AppLayout.vue'
import UnreadAnnouncementsDialog from '@/components/announcements/UnreadAnnouncementsDialog.vue'
import MondayConsolePanel from '@/components/console/MondayConsolePanel.vue'
import DailyMemeOverlay from '@/components/daily-memes/DailyMemeOverlay.vue'
import TransportRequestPrompt from '@/components/transports/TransportRequestPrompt.vue'
import { useAuthStore } from '@/stores/auth.store'
import { socketClient } from '@/sockets/SocketClient'
import { appConfig } from '@/config/app.config'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const usesAppLayout = computed(() => route.meta.layout === 'app')

watch(
  () => authStore.isAuthenticated,
  (isAuthenticated, _previous, onCleanup) => {
    if (!isAuthenticated) return

    const unsubscribe = socketClient.on(authSocketEvents.logout, () => {
      authStore.clearUser()
      void router.replace(appConfig.loginRoute)
    })
    onCleanup(unsubscribe)
  },
  { immediate: true },
)
</script>

<template>
  <ConfirmDialog>
    <template #icon="{ class: iconClass }">
      <span :class="iconClass" class="app-confirm-icon">
        <TriangleAlert :size="24" />
      </span>
    </template>
  </ConfirmDialog>
  <Toast />
  <Toast group="notifications" position="bottom-center" />
  <UnreadAnnouncementsDialog v-if="authStore.isAuthenticated" />
  <MondayConsolePanel v-if="authStore.isAuthenticated" />
  <DailyMemeOverlay v-if="authStore.isAuthenticated" />
  <TransportRequestPrompt v-if="authStore.isAuthenticated" />
  <AppLayout v-if="usesAppLayout">
    <RouterView />
  </AppLayout>
  <RouterView v-else />
</template>

<style scoped>
.app-confirm-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-danger-bg);
  color: var(--app-danger);
}
</style>
