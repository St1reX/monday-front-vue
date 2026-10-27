<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { TriangleAlert } from '@lucide/vue'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'

import AppLayout from '@/layouts/AppLayout.vue'
import UnreadAnnouncementsDialog from '@/components/announcements/UnreadAnnouncementsDialog.vue'
import MondayFunPanel from '@/components/fun/MondayFunPanel.vue'
import { useAuthStore } from '@/stores/auth.store'

const route = useRoute()
const authStore = useAuthStore()
const usesAppLayout = computed(() => route.meta.layout === 'app')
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
  <MondayFunPanel v-if="authStore.isAuthenticated" />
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
  background: var(--color-danger-50);
  color: var(--app-danger);
}
</style>
