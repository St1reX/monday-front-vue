<script setup lang="ts">
import { Boxes, CalendarDays, ClipboardList, MoreHorizontal, Package, RefreshCw } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import WarehouseOrderActionsDialog from './components/WarehouseOrderActionsDialog.vue'
import WarehouseOrderItemsTable from './components/WarehouseOrderItemsTable.vue'
import { useWarehouseOrderDetailsActions } from './composables/useWarehouseOrderDetailsActions'
import { useWarehouseOrderDetailsData } from './composables/useWarehouseOrderDetailsData'
import { useWarehouseOrderDetailsItems } from './composables/useWarehouseOrderDetailsItems'

const router = useRouter()
const actionsVisible = ref(false)
const activeTab = ref<'items' | 'departments'>('items')
const selectedStatus = ref<string | null>(null)
const data = useWarehouseOrderDetailsData()
const items = useWarehouseOrderDetailsItems(data.order, data.itemStatuses, data.setOrder)
const actions = useWarehouseOrderDetailsActions(
  () => data.order.value,
  data.setOrder,
  data.loadPageData,
)
const progress = computed(() => {
  const counts = data.order.value?.counts
  const total = counts?.totalQuantity ?? 0
  const ready = counts?.readyQuantity ?? counts?.collectedQuantity ?? 0
  return { ready, total, percent: total ? Math.round((ready / total) * 100) : 0 }
})
const logistics = computed(() =>
  data.order.value?.isSmallOrder
    ? data.order.value.packageProgress
    : data.order.value?.palletProgress,
)

async function saveStatus(): Promise<void> {
  if (
    !data.order.value ||
    !selectedStatus.value ||
    selectedStatus.value === data.order.value.status.code
  )
    return
  data.setOrder(
    await warehouseApiClient.patchOrderStatus(data.order.value.id, selectedStatus.value),
  )
}

function formatDate(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : new Intl.DateTimeFormat('pl-PL').format(date)
}

function goBack(): void {
  void router.push({ name: 'warehouse-orders' })
}
</script>

<template>
  <main class="warehouse-order-details-page">
    <section class="warehouse-order-details-page__toolbar">
      <div class="warehouse-order-details-page__title">
        <span><Boxes :size="23" /></span>
        <div>
          <Tag value="Magazyn" />
          <h1>{{ data.order?.orderNumber || 'Zamówienie magazynowe' }}</h1>
          <p>{{ data.order?.company || 'Bez kontrahenta' }}</p>
        </div>
      </div>
      <div class="warehouse-order-details-page__actions">
        <Button
          severity="secondary"
          outlined
          aria-label="Wróć do listy"
          title="Wróć do listy"
          @click="goBack"
          >←</Button
        >
        <Button
          severity="secondary"
          outlined
          aria-label="Odśwież"
          title="Odśwież"
          @click="data.loadPageData"
          ><RefreshCw :size="18"
        /></Button>
        <Button label="Akcje" @click="actionsVisible = true"><MoreHorizontal :size="18" /></Button>
      </div>
    </section>

    <div v-if="data.isPageLoadingVisible" class="warehouse-order-details-page__state">
      <ProgressSpinner /><span>Ładuję szczegóły zamówienia...</span>
    </div>
    <Message v-else-if="data.loadError" severity="error">{{ data.loadError }}</Message>
    <Message v-else-if="!data.order" severity="error">Nie znaleziono zamówienia.</Message>

    <template v-else>
      <section class="warehouse-order-details-page__summary">
        <div>
          <ClipboardList :size="18" /><span>Pozycje</span
          ><strong>{{ data.order.counts.itemCount }}</strong>
        </div>
        <div>
          <Package :size="18" /><span>Produkty gotowe</span
          ><strong>{{ progress.ready }} / {{ progress.total }}</strong>
        </div>
        <div>
          <Boxes :size="18" /><span>{{ data.order.isSmallOrder ? 'Paczki' : 'Palety' }}</span
          ><strong>{{ logistics?.ready ?? 0 }} / {{ logistics?.total ?? 0 }}</strong>
        </div>
      </section>

      <section class="warehouse-order-details-page__panel">
        <div class="warehouse-order-details-page__status-row">
          <div>
            <span>Aktualny status</span
            ><Tag
              :value="data.order.status.label"
              :style="{ backgroundColor: data.order.status.color || '#607086' }"
            />
          </div>
          <div class="warehouse-order-details-page__status-form">
            <Select
              v-model="selectedStatus"
              :options="data.orderStatuses"
              option-label="label"
              option-value="code"
              placeholder="Zmień status"
              :disabled="items.isReadOnly"
            />
            <Button
              label="Zapisz status"
              :disabled="items.isReadOnly || !selectedStatus"
              @click="saveStatus"
            />
          </div>
        </div>
        <div class="warehouse-order-details-page__deadline">
          <CalendarDays :size="19" /><span>Termin realizacji</span
          ><strong>{{ formatDate(data.order.dateTo) }}</strong>
        </div>
        <div class="warehouse-order-details-page__progress">
          <div>
            <span>Postęp zamówienia</span><strong>{{ progress.percent }}%</strong>
          </div>
          <ProgressBar :value="progress.percent" :show-value="false" />
        </div>
      </section>

      <section class="warehouse-order-details-page__panel">
        <header>
          <div>
            <h2>Szczegóły zamówienia</h2>
            <p>Pozycje magazynu oraz postęp działów.</p>
          </div>
        </header>
        <nav class="warehouse-order-details-page__tabs" aria-label="Zakładki szczegółów zamówienia">
          <Button
            size="small"
            :severity="activeTab === 'items' ? undefined : 'secondary'"
            :outlined="activeTab !== 'items'"
            label="Pozycje"
            @click="activeTab = 'items'"
          />
          <Button
            v-if="!data.order.isSmallOrder"
            size="small"
            :severity="activeTab === 'departments' ? undefined : 'secondary'"
            :outlined="activeTab !== 'departments'"
            label="Postęp działów"
            @click="activeTab = 'departments'"
          />
        </nav>
        <template v-if="activeTab === 'items'">
          <div class="warehouse-order-details-page__filters">
            <InputText v-model="items.filters.search" placeholder="Szukaj SKU, modelu lub działu" />
            <Select
              v-model="items.filters.department"
              :options="items.departments"
              option-label="label"
              option-value="value"
              placeholder="Dział"
              show-clear
            />
            <Select
              v-model="items.filters.status"
              :options="data.itemStatuses"
              option-label="label"
              option-value="code"
              placeholder="Status"
              show-clear
            />
          </div>
          <WarehouseOrderItemsTable
            :items="items.filteredItems"
            :statuses="data.itemStatuses"
            :is-small-order="data.order.isSmallOrder"
            :is-read-only="items.isReadOnly"
            :can-edit-statuses="items.canEditItemStatuses"
            @update-status="items.updateItemStatus"
          />
        </template>
        <div v-else class="warehouse-order-details-page__department-progress">
          <div
            v-for="department in data.order.departmentProgress"
            :key="department.orderId"
            class="warehouse-order-details-page__department-row"
          >
            <div>
              <strong>{{ department.department.name }}</strong
              ><small>{{ department.orderName || 'Zamówienie działowe' }}</small>
            </div>
            <div>
              <strong>{{ department.completedQuantity }} / {{ department.totalQuantity }}</strong
              ><ProgressBar
                :value="
                  department.totalQuantity
                    ? Math.round((department.completedQuantity / department.totalQuantity) * 100)
                    : 0
                "
                :show-value="false"
              />
            </div>
            <Tag
              :value="
                department.isReadyForWarehouse
                  ? 'Gotowe dla magazynu'
                  : department.status?.label || 'Brak statusu'
              "
              :severity="department.isReadyForWarehouse ? 'success' : 'secondary'"
            />
          </div>
        </div>
      </section>
    </template>

    <WarehouseOrderActionsDialog
      v-model:visible="actionsVisible"
      :archived="Boolean(data.order?.archivedAt)"
      @refresh="actions.refresh"
      @export="actions.exportProducts"
      @archive-or-restore="actions.archiveOrRestore"
    />
  </main>
</template>

<style scoped>
.warehouse-order-details-page {
  display: grid;
  gap: 16px;
}
.warehouse-order-details-page__toolbar,
.warehouse-order-details-page__panel,
.warehouse-order-details-page__summary > div {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
}
.warehouse-order-details-page__toolbar,
.warehouse-order-details-page__status-row,
.warehouse-order-details-page__actions,
.warehouse-order-details-page__status-form,
.warehouse-order-details-page__title,
.warehouse-order-details-page__deadline,
.warehouse-order-details-page__progress > div {
  display: flex;
  align-items: center;
}
.warehouse-order-details-page__toolbar {
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
}
.warehouse-order-details-page__title {
  gap: 13px;
  min-width: 0;
}
.warehouse-order-details-page__title > span {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}
.warehouse-order-details-page__title h1 {
  margin: 7px 0 0;
  color: var(--app-text);
  font-size: 1.7rem;
  line-height: 1.08;
}
.warehouse-order-details-page__title p,
header p {
  margin: 5px 0 0;
  color: var(--app-text-muted);
  font-weight: 700;
}
.warehouse-order-details-page__actions,
.warehouse-order-details-page__status-form {
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
.warehouse-order-details-page__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.warehouse-order-details-page__summary > div {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px;
  align-items: center;
  padding: 14px;
}
.warehouse-order-details-page__summary span {
  color: var(--app-text-muted);
  font-weight: 700;
}
.warehouse-order-details-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
}
.warehouse-order-details-page__panel {
  padding: 18px;
}
.warehouse-order-details-page__status-row {
  justify-content: space-between;
  gap: 16px;
}
.warehouse-order-details-page__status-row > div:first-child {
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-weight: 800;
}
.warehouse-order-details-page__deadline {
  gap: 8px;
  margin-top: 18px;
  color: var(--app-text-muted);
}
.warehouse-order-details-page__deadline strong {
  color: var(--app-text);
}
.warehouse-order-details-page__progress {
  margin-top: 16px;
}
.warehouse-order-details-page__progress > div {
  justify-content: space-between;
  margin-bottom: 7px;
}
.warehouse-order-details-page__tabs {
  display: flex;
  gap: 8px;
  margin-top: 18px;
}
.warehouse-order-details-page__filters {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) repeat(2, minmax(150px, 0.35fr));
  gap: 10px;
  margin: 16px 0;
}
.warehouse-order-details-page__department-progress {
  display: grid;
  gap: 10px;
  margin-top: 16px;
}
.warehouse-order-details-page__department-row {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(180px, 1fr) auto;
  align-items: center;
  gap: 16px;
  padding: 12px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
}
.warehouse-order-details-page__department-row small {
  display: block;
  margin-top: 3px;
  color: var(--app-text-muted);
}
.warehouse-order-details-page__state {
  display: grid;
  place-items: center;
  gap: 10px;
  min-height: 300px;
  color: var(--app-text-muted);
}
@media (max-width: 760px) {
  .warehouse-order-details-page__toolbar,
  .warehouse-order-details-page__status-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .warehouse-order-details-page__actions,
  .warehouse-order-details-page__status-form {
    justify-content: flex-start;
  }
  .warehouse-order-details-page__summary,
  .warehouse-order-details-page__filters {
    grid-template-columns: 1fr;
  }
}
</style>
