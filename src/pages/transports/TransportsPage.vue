<script setup lang="ts">
import { Clock, MapPin, Plus, RefreshCw, Send, Truck } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import DriverRouteFields from './components/DriverRouteFields.vue'
import { formatDateTime } from '@/utils/date/formatDate'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import { useTransportsPage } from './composables/useTransportsPage'

const {
  createDialogVisible,
  openCreateDialog,
  cancellingId,
  canCancelTransport,
  confirmCancelTransport,
  canCreate,
  transports,
  locations,
  isLoading,
  isLoadingOptions,
  isSaving,
  loadError,
  optionsError,
  saveError,
  form,
  groupedTransports,
  waitingCount,
  canSave,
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
          :loading="isLoading || isLoadingOptions"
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

    <Dialog
      v-if="canCreate"
      v-model:visible="createDialogVisible"
      header="Zleć transport"
      modal
      :draggable="false"
      :closable="!isSaving"
      :close-on-escape="!isSaving"
      :style="{ width: 'min(680px, calc(100vw - 24px))' }"
    >
      <form class="transport-form" @submit.prevent="saveTransport">
        <p class="transport-form__description">Wybierz trasę i opisz, co kierowca ma przewieźć.</p>
        <Message v-if="optionsError" severity="error" :closable="false">{{ optionsError }}</Message>
        <Message v-if="saveError" severity="error" :closable="false">{{ saveError }}</Message>
        <DriverRouteFields
          v-model:pickup-warehouse-id="form.pickupWarehouseId"
          v-model:pickup-production-site-id="form.pickupProductionSiteId"
          v-model:delivery-warehouse-id="form.deliveryWarehouseId"
          v-model:delivery-production-site-id="form.deliveryProductionSiteId"
          :locations="locations"
          :loading="isLoadingOptions"
          :disabled="isSaving || isLoadingOptions || Boolean(optionsError)"
        />
        <label class="transport-form__notes">
          <span>Co przewieźć? <small>(wymagane)</small></span>
          <Textarea
            v-model="form.notes"
            rows="3"
            auto-resize
            required
            :maxlength="5000"
            :disabled="isSaving"
            placeholder="Np. 3 kartony elementów z hali A do magazynu — czekają przy bramie."
            fluid
          />
        </label>
        <div class="transport-form__actions">
          <Button type="submit" label="Zleć transport" :loading="isSaving" :disabled="!canSave">
            <template #icon><Send :size="17" /></template>
          </Button>
        </div>
      </form>
    </Dialog>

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
              <p>
                {{
                  item.notes ??
                  (item.palletCount
                    ? `Transport palet / skrzyń: ${item.palletCount} szt.`
                    : 'Transport bez komentarza')
                }}
              </p>
              <small>#{{ item.id }} · {{ formatDateTime(item.createdAt) }}</small>
            </div>
            <Tag :value="item.status.label" :style="getStatusStyle(item.status)" />
            <Button
              v-if="canCancelTransport(item)"
              label="Anuluj transport"
              severity="danger"
              text
              :loading="cancellingId === item.id"
              :disabled="cancellingId !== null"
              @click="confirmCancelTransport(item)"
            />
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
.transport-form {
  display: grid;
  gap: 16px;
}
.transport-form__description {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.88rem;
}
.transport-form__notes {
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
.transport-form__notes small {
  font-weight: 500;
}
.transport-form__actions {
  display: flex;
  justify-content: flex-end;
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
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 24px;
}
.transport-items li + li {
  border-top: 1px solid var(--app-border);
}
.transport-item__content {
  min-width: 0;
}
.transport-item__content p {
  margin: 0 0 7px;
  color: var(--app-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.transport-item__content small {
  color: var(--app-text-muted);
  font-size: 0.76rem;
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
  .transport-items li {
    flex-direction: column;
    gap: 10px;
  }
  .transport-form__actions :deep(.p-button) {
    width: 100%;
  }
}
</style>
