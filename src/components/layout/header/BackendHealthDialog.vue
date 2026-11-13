<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Database, RadioTower, Server, type LucideIcon } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { healthApiClient } from '@/api/health/HealthApiClient'
import type {
  HealthComponentStatus,
  HealthReadyResponse,
} from '@/types/health/responses/health.response.types'

type BackendServiceRow = {
  key: 'api' | 'database' | 'redis'
  label: string
  description: string
  status: HealthComponentStatus | 'unknown'
  icon: LucideIcon
}

const visible = defineModel<boolean>('visible', { required: true })
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const liveStatus = ref<HealthComponentStatus | null>(null)
const readyStatus = ref<HealthReadyResponse | null>(null)

const overallStatus = computed<HealthComponentStatus | 'unknown'>(() => {
  if (errorMessage.value) {
    return 'error'
  }

  if (!liveStatus.value && !readyStatus.value) {
    return 'unknown'
  }

  return liveStatus.value === 'ok' && readyStatus.value?.status === 'ok' ? 'ok' : 'error'
})

const serviceRows = computed<BackendServiceRow[]>(() => [
  {
    key: 'api',
    label: 'API',
    description: 'Warstwa HTTP backendu',
    status: liveStatus.value ?? 'unknown',
    icon: Server,
  },
  {
    key: 'database',
    label: 'Baza danych',
    description: 'Połączenie Prisma z bazą',
    status: readyStatus.value?.components.database ?? 'unknown',
    icon: Database,
  },
  {
    key: 'redis',
    label: 'Redis',
    description: 'Sesje, cache i obecność',
    status: readyStatus.value?.components.redis ?? 'unknown',
    icon: RadioTower,
  },
])

watch(visible, (isVisible) => {
  if (isVisible) {
    void loadBackendHealth()
  }
})

async function loadBackendHealth(): Promise<void> {
  isLoading.value = true
  errorMessage.value = null

  try {
    const [liveResponse, readyResponse] = await Promise.all([
      healthApiClient.live(),
      healthApiClient.ready(),
    ])

    liveStatus.value = liveResponse.status
    readyStatus.value = readyResponse
  } catch {
    liveStatus.value = null
    readyStatus.value = null
    errorMessage.value = 'Nie udało się pobrać statusu usług backendu.'
  } finally {
    isLoading.value = false
  }
}

function getHealthLabel(status: BackendServiceRow['status']): string {
  if (status === 'ok') {
    return 'Działa'
  }

  if (status === 'error') {
    return 'Problem'
  }

  return 'Nieznany'
}

function getHealthSeverity(
  status: BackendServiceRow['status'],
): 'success' | 'danger' | 'secondary' {
  if (status === 'ok') {
    return 'success'
  }

  if (status === 'error') {
    return 'danger'
  }

  return 'secondary'
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    header="Status usług"
    class="backend-health-dialog"
  >
    <div class="backend-health-dialog__content">
      <div class="backend-health-dialog__summary">
        <span class="backend-health-dialog__icon">
          <RadioTower :size="24" />
        </span>
        <div>
          <strong>Backend Monday</strong>
          <p>Aktualny stan API oraz zależnych usług.</p>
        </div>
        <Tag :value="getHealthLabel(overallStatus)" :severity="getHealthSeverity(overallStatus)" />
      </div>

      <div v-if="isLoading" class="backend-health-dialog__loading">
        <ProgressSpinner
          style="width: 34px; height: 34px"
          :stroke-width="5"
          aria-label="Ładowanie statusu usług"
        />
        <span>Sprawdzam usługi...</span>
      </div>

      <Message v-else-if="errorMessage" severity="error">
        {{ errorMessage }}
      </Message>

      <div v-else class="backend-health-dialog__list">
        <div v-for="service in serviceRows" :key="service.key" class="backend-health-dialog__row">
          <span class="backend-health-dialog__row-icon">
            <component :is="service.icon" :size="20" />
          </span>
          <div>
            <strong>{{ service.label }}</strong>
            <small>{{ service.description }}</small>
          </div>
          <Tag
            :value="getHealthLabel(service.status)"
            :severity="getHealthSeverity(service.status)"
          />
        </div>
      </div>

      <div class="backend-health-dialog__actions">
        <Button
          type="button"
          label="Odśwież"
          outlined
          :loading="isLoading"
          @click="loadBackendHealth"
        />
      </div>
    </div>
  </Dialog>
</template>

<style scoped>
.backend-health-dialog__content {
  width: min(520px, 82vw);
  display: grid;
  gap: 16px;
}

.backend-health-dialog__summary {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-primary-900) 14%, transparent);
  border-radius: var(--app-radius-md);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--color-primary-900) 7%, transparent), color-mix(in srgb, var(--color-white) 86%, transparent)),
    var(--color-neutral-50);
}

.backend-health-dialog__icon,
.backend-health-dialog__row-icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.backend-health-dialog__icon {
  width: 46px;
  height: 46px;
}

.backend-health-dialog__summary strong,
.backend-health-dialog__row strong {
  color: var(--app-text);
  font-weight: 950;
}

.backend-health-dialog__summary p {
  margin: 3px 0 0;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 650;
}

.backend-health-dialog__loading {
  min-height: 136px;
  display: grid;
  place-items: center;
  gap: 10px;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 800;
}

.backend-health-dialog__list {
  display: grid;
  gap: 10px;
}

.backend-health-dialog__row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 13px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
}

.backend-health-dialog__row-icon {
  width: 40px;
  height: 40px;
}

.backend-health-dialog__row small {
  display: block;
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 650;
}

.backend-health-dialog__actions {
  display: flex;
  justify-content: flex-end;
}
</style>
