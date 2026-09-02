<script setup lang="ts">
import { ShieldAlert } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

const visible = defineModel<boolean>('visible', { required: true })
const confirmed = defineModel<boolean>('confirmed', { default: false })

defineProps<{
  errors?: string[]
  eyebrow: string
  isLoading?: boolean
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

        <div v-if="errors?.length" class="blocking-action-dialog__errors">
          <strong>Nie można wykonać akcji:</strong>
          <ul>
            <li v-for="error in errors" :key="error">{{ error }}</li>
          </ul>
        </div>

        <label class="blocking-action-dialog__check">
          <input v-model="confirmed" type="checkbox">
          <span>{{ confirmationLabel }}</span>
        </label>

        <div class="blocking-action-dialog__actions">
          <Button type="button" severity="secondary" outlined label="Wróć, sprawdzę" @click="close" />
          <Button
            type="button"
            severity="danger"
            :label="confirmLabel"
            :disabled="!confirmed"
            :loading="isLoading"
            @click="confirmAction"
          />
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
  border: 1px solid rgba(245, 158, 11, 0.42);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text);
  box-shadow: 0 26px 70px rgba(18, 31, 104, 0.22), 0 0 0 8px rgba(245, 158, 11, 0.1);
  overflow: hidden;
}

.blocking-action-dialog__stripe {
  padding: 12px 16px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(239, 68, 68, 0.1));
  color: #92400e;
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
  background: rgba(245, 158, 11, 0.14);
  color: #b45309;
}

.blocking-action-dialog__title h2 {
  margin: 0;
  color: var(--app-text);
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
  border: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: var(--app-radius);
  background: rgba(255, 251, 235, 0.78);
  color: #78350f;
  font-size: 0.95rem;
  line-height: 1.35;
}

.blocking-action-dialog__errors {
  display: grid;
  gap: 8px;
  padding: 13px;
  border: 1px solid rgba(239, 68, 68, 0.25);
  border-radius: var(--app-radius);
  background: rgba(254, 242, 242, 0.9);
  color: #991b1b;
}

.blocking-action-dialog__errors strong {
  font-size: 0.9rem;
  font-weight: 950;
}

.blocking-action-dialog__errors ul {
  display: grid;
  gap: 6px;
  margin: 0;
  padding-left: 18px;
}

.blocking-action-dialog__errors li {
  line-height: 1.35;
}

.blocking-action-dialog__check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px;
  border: 1px dashed rgba(245, 158, 11, 0.5);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
  color: var(--app-text);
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
