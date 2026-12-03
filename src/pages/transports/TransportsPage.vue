<script setup lang="ts">
import { Clock, MapPin, Plus, RefreshCw, Truck, Eye } from '@lucide/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Tag from 'primevue/tag'

import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import TransportFormDialog from './components/TransportFormDialog.vue'
import TransportDetailsDialog from './components/TransportDetailsDialog.vue'
import {
  driverTransportTypeLabels,
  driverTransportTypes,
  driverTransportSources,
} from '@/constants/drivers/drivers.const'
import { formatDateTime } from '@/utils/date/formatDate'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import { useTransportsPage } from './composables/useTransportsPage'

const {
  initialType,
  detailsVisible,
  selectedTransport,
  detailsLoading,
  detailsError,
  selectTransport,
  createDialogVisible,
  openCreateDialog,
  cancellingId,
  canCancelTransport,
  confirmCancelTransport,
  canCreate,
  transports,
  isLoading,
  isSaving,
  loadError,
  saveError,
  groupedTransports,
  waitingCount,
  refresh,
  saveTransport,
} = useTransportsPage()
</script>

<template>
  <main class="transports-page">
    <AppPageHeader
      eyebrow="Transport wewnętrzny"
      title="Transporty"
      description="Zleć przewóz kierowcy i sprawdź, które transporty są w trakcie realizacji."
      :icon="Truck"
    >
      <template #actions>
        <Button v-if="canCreate" label="Zleć transport" @click="openCreateDialog">
          <template #icon><Plus :size="17" /></template>
        </Button>
        <Button
          type="button"
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          :disabled="isSaving"
          @click="refresh"
        >
          <template #icon><RefreshCw :size="17" /></template>
        </Button>
      </template>
    </AppPageHeader>

    <AppStatistics
      :items="[
        { icon: Truck, label: 'Aktywne zlecenia', value: transports.length },
        { icon: Clock, label: 'Oczekujące', value: waitingCount },
        { icon: Truck, label: 'W realizacji', value: transports.length - waitingCount },
        { icon: MapPin, label: 'Aktywne trasy', value: groupedTransports.length },
      ]"
    />

    <TransportFormDialog
      v-if="canCreate"
      v-model:visible="createDialogVisible"
      :saving="isSaving"
      :error="saveError"
      :initial-type="initialType"
      @save="saveTransport"
    />
    <TransportDetailsDialog
      v-model:visible="detailsVisible"
      :transport="selectedTransport"
      :loading="detailsLoading"
      :error="detailsError"
    />

    <section class="transport-list" :aria-busy="isLoading">
      <header class="transport-list__header">
        <h2>Aktywne zlecenia</h2>
        <p>Zlecenia są pogrupowane według miejsca odbioru i dostawy.</p>
      </header>
      <Message v-if="loadError" severity="error" :closable="false">{{ loadError }}</Message>
      <div v-if="isLoading && !transports.length" class="transport-state" role="status">
        Ładowanie zleceń…
      </div>
      <div v-else-if="!loadError && !transports.length" class="transport-card transport-state">
        <Truck :size="32" /><strong>Brak aktywnych zleceń</strong
        ><span>Nowe transporty pojawią się tutaj po zleceniu.</span>
      </div>
      <article v-for="group in groupedTransports" :key="group.key" class="transport-card">
        <header class="transport-route">
          <div>
            <strong
              >{{ group.pickup?.name ?? '—' }} <span aria-hidden="true">→</span>
              {{ group.delivery?.name ?? '—' }}</strong
            >
            <small>Zlecenia na trasie: {{ group.items.length }}</small>
          </div>
          <Tag :value="String(group.items.length)" severity="secondary" />
        </header>
        <ul class="transport-items">
          <li v-for="item in group.items" :key="item.id">
            <div class="transport-item__content">
              <header class="transport-item__header">
                <strong>{{ driverTransportTypeLabels[item.type] }}</strong>
                <Tag :value="item.status.label" :style="getStatusStyle(item.status)" />
              </header>
              <p v-if="item.notes">{{ item.notes }}</p>
              <div v-if="item.type !== driverTransportTypes.custom" class="transport-item__cargo">
                <span v-if="item.palletCount">Palety / skrzynie: {{ item.palletCount }}</span>
                <span v-if="item.orderItemCount">Pozycje zamówień: {{ item.orderItemCount }}</span>
                <span v-if="item.shortageCount">Braki: {{ item.shortageCount }}</span>
              </div>
              <div class="transport-item__meta">
                <span
                  >Utworzono przez:
                  <strong>{{
                    item.creator?.username ??
                    (item.source === driverTransportSources.automatic ? 'Automat' : 'Usunięty użytkownik')
                  }}</strong></span
                >
                <time :datetime="item.createdAt">{{ formatDateTime(item.createdAt) }}</time>
              </div>
            </div>
            <div class="transport-item__actions">
              <Button
                label="Szczegóły"
                size="small"
                outlined
                severity="secondary"
                @click="selectTransport(item.id)"
              >
                <template #icon><Eye :size="16" /></template>
              </Button>
              <Button
                v-if="canCancelTransport(item)"
                label="Anuluj"
                aria-label="Anuluj transport"
                size="small"
                severity="danger"
                text
                :loading="cancellingId === item.id"
                :disabled="cancellingId !== null"
                @click="confirmCancelTransport(item)"
              />
            </div>
          </li>
        </ul>
      </article>
    </section>
  </main>
</template>

<style scoped>
.transports-page {
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
}
.transport-card {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
}
.transport-list__header {
  padding: 0;
}
h2 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.05rem;
}
.transport-list__header p {
  margin: 6px 0 0;
  color: var(--app-text-muted);
  font-size: 0.88rem;
}
.transport-list {
  display: grid;
  gap: 14px;
}
.transport-route {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 24px;
  background: var(--app-surface-tinted);
  border-bottom: 1px solid var(--app-border);
}
.transport-route strong {
  display: block;
  color: var(--app-text-heading);
  overflow-wrap: anywhere;
}
.transport-route strong span {
  padding: 0 8px;
  color: var(--app-primary);
}
.transport-route small {
  display: block;
  margin-top: 5px;
  color: var(--app-text-muted);
}
.transport-items {
  margin: 0;
  padding: 0;
  list-style: none;
}
.transport-items li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 20px 24px;
}
.transport-items li + li {
  border-top: 1px solid var(--app-border);
}
.transport-item__content {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 8px;
}
.transport-item__header {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.transport-item__header > strong {
  color: var(--app-text-heading);
  font-size: 0.9rem;
}
.transport-item__content p {
  margin: 0;
  color: var(--app-text);
  font-size: 0.86rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.transport-item__meta,
.transport-item__cargo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  line-height: 1.5;
}
.transport-item__meta strong {
  color: var(--app-text);
  font-weight: 600;
}
.transport-item__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
  gap: 8px;
}
.transport-items :deep(.p-tag) {
  flex-shrink: 0;
}
.transport-state {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 36px 20px;
  text-align: center;
  color: var(--app-text-muted);
}
@media (max-width: 640px) {
  .transports-page {
    padding: 16px;
  }
  .transport-route,
  .transport-items li {
    padding: 18px;
  }
  .transport-item__actions {
    justify-content: flex-start;
    flex-wrap: wrap;
  }
  .transport-items li {
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
  }
}
</style>
