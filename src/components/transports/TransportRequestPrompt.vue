<script setup lang="ts">
import { onScopeDispose, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Truck } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

import { driverTransportTypes } from '@/constants/drivers/drivers.const'
import { useTransportPrompt } from '@/components/transports/composables/useTransportPrompt'

const { visible, dismiss, snooze } = useTransportPrompt()
const route = useRoute()
const router = useRouter()

watch(() => route.fullPath, dismiss)
onScopeDispose(dismiss)

async function requestTransport(): Promise<void> {
  await router.push({ name: 'transports', query: { create: 'true', type: driverTransportTypes.cut_parts } })
  dismiss()
}
</script>

<template>
  <Dialog
    :visible="visible"
    header="Zlecić transport?"
    position="bottomright"
    :draggable="false"
    :closable="false"
    :style="{ width: 'min(380px, calc(100vw - 24px))' }"
    @update:visible="!$event && snooze()"
  >
    <div class="transport-prompt">
      <div class="transport-prompt__message">
        <span class="transport-prompt__icon"><Truck :size="22" /></span>
        <p>Czy chcesz zlecić transport nagromadzonych formatek?</p>
      </div>
      <small>Po wybraniu „Nie” zapytamy ponownie najwcześniej za 10 minut.</small>
      <div class="transport-prompt__actions">
        <Button label="Nie" severity="secondary" outlined @click="snooze" />
        <Button label="Tak" @click="requestTransport" />
      </div>
    </div>
  </Dialog>
</template>

<style scoped>
.transport-prompt {
  display: grid;
  gap: 16px;
}
.transport-prompt__message {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.transport-prompt__message p {
  margin: 0;
  color: var(--app-text);
  font-size: 0.88rem;
  line-height: 1.6;
}
.transport-prompt__icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.transport-prompt small {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  line-height: 1.5;
}
.transport-prompt__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
</style>
