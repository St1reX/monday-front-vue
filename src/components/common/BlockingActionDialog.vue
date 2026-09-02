<script setup lang="ts">
import { ShieldAlert } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

const visible = defineModel<boolean>('visible', { required: true })
const confirmed = defineModel<boolean>('confirmed', { default: false })

defineProps<{
  eyebrow: string
  title: string
  warnings: string[]
  confirmationLabel: string
  confirmLabel: string
}>()

const emit = defineEmits<{
  confirm: []
}>()

function close(): void {
  confirmed.value = false
  visible.value = false
}

function confirmAction(): void {
  if (!confirmed.value) return

  emit('confirm')
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="blocking-action-dialog"
    :style="{ width: 'min(720px, calc(100vw - 24px))' }"
    @hide="confirmed = false"
  >
    <div class="blocking-action-dialog__shell">
      <div class="blocking-action-dialog__stripe">{{ eyebrow }}</div>
      <div class="blocking-action-dialog__body">
        <div class="blocking-action-dialog__title">
          <span><ShieldAlert :size="28" /></span>
          <h2>{{ title }}</h2>
        </div>

        <div class="blocking-action-dialog__warnings">
          <strong v-for="warning in warnings" :key="warning">{{ warning }}</strong>
        </div>

        <label class="blocking-action-dialog__check">
          <input v-model="confirmed" type="checkbox">
          <span>{{ confirmationLabel }}</span>
        </label>

        <div class="blocking-action-dialog__actions">
          <Button type="button" severity="secondary" outlined label="Wróć, sprawdzę" @click="close" />
          <Button type="button" severity="danger" :label="confirmLabel" :disabled="!confirmed" @click="confirmAction" />
        </div>
      </div>
    </div>
  </Dialog>
</template>

<style scoped>
.blocking-action-dialog :deep(.p-dialog-content) {
  padding: 0;
  background: transparent;
}

.blocking-action-dialog :deep(.p-dialog-header) {
  display: none;
}

.blocking-action-dialog__shell {
  border: 4px solid #facc15;
  border-radius: var(--app-radius);
  background: #450a0a;
  color: #fff7ed;
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.42), 0 0 0 8px rgba(250, 204, 21, 0.2);
  overflow: hidden;
}

.blocking-action-dialog__stripe {
  padding: 12px 16px;
  background: #facc15;
  color: #450a0a;
  font-size: 0.95rem;
  font-weight: 950;
  text-align: center;
  text-transform: uppercase;
}

.blocking-action-dialog__body {
  display: grid;
  gap: 16px;
  padding: 22px;
}

.blocking-action-dialog__title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.blocking-action-dialog__title span {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: #7f1d1d;
  color: #facc15;
}

.blocking-action-dialog__title h2 {
  margin: 0;
  color: #ffffff;
  font-size: 1.55rem;
  font-weight: 950;
  line-height: 1.12;
}

.blocking-action-dialog__warnings {
  display: grid;
  gap: 10px;
}

.blocking-action-dialog__warnings strong {
  padding: 12px;
  border: 2px solid #f97316;
  border-radius: var(--app-radius);
  background: #7f1d1d;
  color: #ffffff;
  font-size: 0.95rem;
  line-height: 1.35;
}

.blocking-action-dialog__check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px;
  border: 2px dashed #facc15;
  border-radius: var(--app-radius);
  background: #581c0c;
  color: #ffffff;
  font-weight: 850;
  line-height: 1.35;
}

.blocking-action-dialog__check input {
  width: 20px;
  height: 20px;
  margin-top: 1px;
  accent-color: #facc15;
}

.blocking-action-dialog__actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 640px) {
  .blocking-action-dialog__title {
    align-items: flex-start;
  }

  .blocking-action-dialog__title h2 {
    font-size: 1.25rem;
  }
}
</style>
