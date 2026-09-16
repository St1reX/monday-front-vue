<script setup lang="ts">
import {
  Boxes,
  Layers,
  ListChecks,
  MoreHorizontal,
  Package,
  PackageSearch,
  Save,
  Search,
  Timer,
  TriangleAlert,
} from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppToast } from '@/composables/useAppToast'
import WarehouseOrderActionsDialog from './components/WarehouseOrderActionsDialog.vue'
import WarehouseOrderFilesDialog from './components/WarehouseOrderFilesDialog.vue'
import WarehouseOrderItemsTable from './components/WarehouseOrderItemsTable.vue'
import { useWarehouseOrderDetailsActions } from './composables/useWarehouseOrderDetailsActions'
import { useWarehouseOrderDetailsData } from './composables/useWarehouseOrderDetailsData'
import { useWarehouseOrderDetailsItems } from './composables/useWarehouseOrderDetailsItems'

const actionsVisible = ref(false)
const filesVisible = ref(false)
const router = useRouter()
const toast = useAppToast()
const activeTab = ref<'items' | 'departments'>('items')
const selectedStatus = ref<string | null>(null)
const {
  isPageLoadingVisible,
  itemStatuses,
  loadError,
  loadPageData,
  order,
  orderStatuses,
  setOrder,
} = useWarehouseOrderDetailsData()
const {
  canEditItemStatuses,
  departments,
  filteredItems,
  filters,
  isReadOnly,
  updateItemStatus,
} = useWarehouseOrderDetailsItems(order, itemStatuses, setOrder)
const actions = useWarehouseOrderDetailsActions(
  () => order.value,
  setOrder,
  loadPageData,
)
const progress = computed(() => {
  const counts = order.value?.counts
  const total = counts?.totalQuantity ?? 0
  const ready = counts?.readyQuantity ?? counts?.collectedQuantity ?? 0
  return { ready, total }
})
const logistics = computed(() =>
  order.value?.isSmallOrder ? order.value.packageProgress : order.value?.palletProgress,
)
const deadline = computed(() => {
  const value = order.value?.dateTo
  if (!value) return { label: 'Brak wyznaczonego terminu', tone: 'muted' }

  const daysUntilDeadline = Math.ceil(
    (new Date(value).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000,
  )
  if (daysUntilDeadline < 0) return { label: 'Termin minął', tone: 'danger' }
  if (daysUntilDeadline === 0) return { label: 'Termin realizacji: dziś', tone: 'danger' }
  if (daysUntilDeadline === 1) return { label: 'Termin realizacji: jutro', tone: 'default' }
  return { label: `Pozostało dni: ${daysUntilDeadline}`, tone: 'ok' }
})

watch(
  order,
  (nextOrder) => {
    selectedStatus.value = nextOrder?.status.code ?? null
  },
  { immediate: true },
)

async function saveStatus(): Promise<void> {
  if (
    !order.value ||
    !selectedStatus.value ||
    selectedStatus.value === order.value.status.code
  )
    return
  setOrder(
    await warehouseApiClient.patchOrderStatus(order.value.id, selectedStatus.value),
  )
}

async function copyPublicLink(): Promise<void> {
  if (!order.value?.publicShareToken) return

  const path = router.resolve({
    name: 'warehouse-order-public',
    params: { token: order.value.publicShareToken },
  }).href
  const link = new URL(path, window.location.origin).href

  await navigator.clipboard.writeText(link)
  toast.success('Link skopiowany', 'Możesz przekazać go kontrahentowi.')
}

function formatDate(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : new Intl.DateTimeFormat('pl-PL').format(date)
}

function formatDateTime(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '-'
    : new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

</script>

<template>
  <main class="warehouse-order-details-page">
    <div v-if="isPageLoadingVisible" class="warehouse-order-details-page__state">
      <ProgressSpinner /><span>Ładuję szczegóły zamówienia...</span>
    </div>
    <Message v-else-if="loadError" severity="error">{{ loadError }}</Message>
    <Message v-else-if="!order" severity="error">Nie znaleziono zamówienia.</Message>

    <template v-else>
      <section class="warehouse-order-details-page__panel">
        <header class="warehouse-order-details-page__panel-header warehouse-order-details-page__panel-header--meta">
          <div class="warehouse-order-details-page__meta-badges">
            <span class="warehouse-order-details-page__meta-badge"
              >Utworzone <strong>{{ formatDateTime(order.createdAt) }}</strong></span
            >
            <span v-if="order.archivedAt" class="warehouse-order-details-page__meta-badge"
              >Wysłane <strong>{{ formatDateTime(order.archivedAt) }}</strong></span
            >
          </div>
          <Button label="Akcje" @click="actionsVisible = true"><MoreHorizontal :size="18" /></Button>
        </header>
        <div class="warehouse-order-details-page__panel-body">
          <div v-if="order.noPallets" class="warehouse-order-details-page__no-pallets">
            <span><TriangleAlert :size="19" /></span>
            <div>
              <strong>Zamówienie zbierane bez palet</strong>
              <p>Pozycje będą przypisane do M01, a wagi kolejnych palet wpisywane ręcznie.</p>
            </div>
          </div>
          <div class="warehouse-order-details-page__status-toolbar">
            <div>
              <p>Aktualny status</p>
              <Tag
                :value="order.status.label"
                :style="{ backgroundColor: order.status.color || '#607086' }"
                class="warehouse-order-details-page__status-pill"
              />
            </div>
            <div class="warehouse-order-details-page__detail-actions">
              <Select
                v-model="selectedStatus"
                :options="orderStatuses"
                option-label="label"
                option-value="code"
                placeholder="Zmień status"
                :disabled="isReadOnly"
              />
              <Button
                label="Zapisz status"
                :disabled="isReadOnly || !selectedStatus"
                @click="saveStatus"
                ><Save :size="17"
              /></Button>
            </div>
          </div>
          <div class="warehouse-order-details-page__deadline" :class="`is-${deadline.tone}`">
            <span><Timer :size="22" /></span>
            <div>
              <small>Termin realizacji</small>
              <strong>{{ formatDate(order.dateTo) }}</strong>
              <p>{{ deadline.label }}</p>
            </div>
          </div>
          <div class="warehouse-order-details-page__stats-grid">
            <article>
              <span><Package :size="21" /></span>
              <div><strong>{{ progress.ready }} / {{ progress.total }}</strong><small>Produkty gotowe</small></div>
            </article>
            <article>
              <span><ListChecks :size="21" /></span>
              <div><strong>{{ order.counts.notCollectedQuantity }}</strong><small>Do działów</small></div>
            </article>
            <article>
              <span><Boxes :size="21" /></span>
              <div><strong>{{ logistics?.ready ?? 0 }} / {{ logistics?.total ?? 0 }}</strong><small>{{ order.isSmallOrder ? 'Paczki gotowe' : 'Palety gotowe' }}</small></div>
            </article>
            <article>
              <span><Layers :size="21" /></span>
              <div><strong>{{ order.counts.itemCount }}</strong><small>Pozycje</small></div>
            </article>
          </div>
        </div>
      </section>

      <section class="warehouse-order-details-page__panel">
        <header class="warehouse-order-details-page__panel-header">
          <div>
            <h2>Szczegóły zamówienia</h2>
            <small>Pozycje magazynu oraz postęp działów.</small>
          </div>
        </header>
        <nav class="warehouse-order-details-page__tabs" aria-label="Zakładki szczegółów zamówienia">
          <button
            type="button"
            class="warehouse-order-details-page__tab"
            :class="{ 'is-active': activeTab === 'items' }"
            :aria-selected="activeTab === 'items'"
            @click="activeTab = 'items'"
          ><Package :size="17" /> Pozycje</button>
          <button
            v-if="!order.isSmallOrder"
            type="button"
            class="warehouse-order-details-page__tab"
            :class="{ 'is-active': activeTab === 'departments' }"
            :aria-selected="activeTab === 'departments'"
            @click="activeTab = 'departments'"
          ><ListChecks :size="17" /> Postęp działów</button>
        </nav>
        <template v-if="activeTab === 'items'">
          <div class="warehouse-order-details-page__filters">
            <label><Search :size="18" /><InputText v-model="filters.search" placeholder="Szukaj SKU, modelu lub działu" /></label>
            <Select
              v-model="filters.department"
              :options="departments"
              option-label="label"
              option-value="value"
              placeholder="Dział"
              show-clear
            />
            <Select
              v-model="filters.status"
              :options="itemStatuses"
              option-label="label"
              option-value="code"
              placeholder="Status"
              show-clear
            />
            <span>{{ filteredItems.length }} / {{ order.items?.length ?? 0 }} pozycji</span>
          </div>
          <div v-if="filteredItems.length" class="warehouse-order-details-page__table-wrap">
            <WarehouseOrderItemsTable
              :items="filteredItems"
              :statuses="itemStatuses"
              :is-small-order="order.isSmallOrder"
              :is-read-only="isReadOnly"
              :can-edit-statuses="canEditItemStatuses"
              @update-status="updateItemStatus"
            />
          </div>
          <div v-else class="warehouse-order-details-page__empty-state">
            <PackageSearch :size="30" />
            <strong>Brak wyników dla wybranych filtrów</strong>
            <span>Zmień wyszukiwaną frazę albo wyczyść filtry działu i statusu.</span>
          </div>
        </template>
        <div v-else-if="order.departmentProgress.length" class="warehouse-order-details-page__table-wrap">
          <table class="warehouse-order-details-page__department-table">
            <thead><tr><th>Dział</th><th>Zamówienie</th><th>Gotowe</th><th>Status</th><th>Pozycje</th></tr></thead>
            <tbody>
          <tr
            v-for="department in order.departmentProgress"
            :key="department.orderId"
          >
            <td>{{ department.department.name }}</td>
            <td>{{ department.orderName || '-' }}</td>
            <td><strong>{{ department.completedQuantity }} / {{ department.totalQuantity }}</strong><ProgressBar
                :value="
                  department.totalQuantity
                    ? Math.round((department.completedQuantity / department.totalQuantity) * 100)
                    : 0
                "
                :show-value="false"
              /></td>
            <td><Tag
              :value="
                department.isReadyForWarehouse
                  ? 'Gotowe dla magazynu'
                  : department.status?.label || 'Brak statusu'
              "
              :severity="department.isReadyForWarehouse ? 'success' : 'secondary'"
            /></td>
            <td>{{ department.itemCount }}</td>
          </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="warehouse-order-details-page__empty-state">
          <ListChecks :size="30" />
          <strong>Brak zamówień działowych</strong>
          <span>Pozycje nie zostały jeszcze przekazane do żadnego działu produkcyjnego.</span>
        </div>
      </section>
    </template>

    <WarehouseOrderActionsDialog
      v-model:visible="actionsVisible"
      :archived="Boolean(order?.archivedAt)"
      @refresh="actions.refresh"
      @export="actions.exportProducts"
      @manage-files="filesVisible = true"
      @copy-public-link="copyPublicLink"
      @archive-or-restore="actions.archiveOrRestore"
    />
    <WarehouseOrderFilesDialog
      v-if="order"
      v-model:visible="filesVisible"
      :order-id="order.id"
    />
  </main>
</template>

<style scoped>
.warehouse-order-details-page {
  --warehouse-detail-border: #dce4ee;
  --warehouse-detail-border-soft: #e8edf5;
  --warehouse-detail-muted: #607086;
  --warehouse-detail-text: #0b2742;
  display: grid;
  gap: 1rem;
}
.warehouse-order-details-page__detail-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.6rem;
}
.warehouse-order-details-page__panel {
  min-width: 0;
  border: 1px solid var(--warehouse-detail-border);
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 4%);
}
.warehouse-order-details-page__panel-header {
  padding: 1rem;
  border-bottom: 1px solid var(--warehouse-detail-border-soft);
}
.warehouse-order-details-page__panel-header--meta { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
.warehouse-order-details-page__panel-header h1,
.warehouse-order-details-page__panel-header h2,
.warehouse-order-details-page__panel-header p,
.warehouse-order-details-page__panel-header small { margin: 0; }
.warehouse-order-details-page__panel-header h1 { font-size: 1.08rem; line-height: 1.2; }
.warehouse-order-details-page__panel-header h2 { margin-top: 1rem; font-size: 1rem; }
.warehouse-order-details-page__panel-header p,
.warehouse-order-details-page__panel-header small { display: block; margin-top: .35rem; color: var(--warehouse-detail-muted); font-size: .86rem; font-weight: 700; }
.warehouse-order-details-page__panel-body { padding: 1rem; }
.warehouse-order-details-page__meta-badges { display: flex; flex-wrap: wrap; gap: .5rem; }
.warehouse-order-details-page__meta-badge { display: inline-flex; gap: .35rem; min-height: 30px; align-items: center; border: 1px solid var(--warehouse-detail-border-soft); border-radius: 8px; padding: .35rem .55rem; background: #f7f9fc; color: var(--warehouse-detail-muted); font-size: .78rem; font-weight: 700; }
.warehouse-order-details-page__meta-badge strong { color: var(--warehouse-detail-text); }
.warehouse-order-details-page__no-pallets { display: grid; grid-template-columns: 42px minmax(0,1fr); gap: .85rem; align-items: start; margin-bottom: 1rem; border: 1px solid #fecaca; border-left: 5px solid #ef4444; border-radius: 8px; padding: .95rem; background: #fff7f7; color: #7f1d1d; }
.warehouse-order-details-page__no-pallets > span { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 8px; background: #fee2e2; color: #b91c1c; }
.warehouse-order-details-page__no-pallets strong, .warehouse-order-details-page__no-pallets p { margin: 0; }
.warehouse-order-details-page__no-pallets p { margin-top: .2rem; color: #991b1b; font-size: .9rem; font-weight: 700; line-height: 1.45; }
.warehouse-order-details-page__status-toolbar { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: .8rem; align-items: center; margin-bottom: 1rem; border: 1px solid var(--warehouse-detail-border-soft); border-radius: 8px; padding: .8rem; background: linear-gradient(180deg,#fff,#f7f9fc); }
.warehouse-order-details-page__status-toolbar p { margin: 0; color: var(--warehouse-detail-muted); font-size: .78rem; font-weight: 800; text-transform: uppercase; }
.warehouse-order-details-page__status-pill { min-height:40px; margin-top:.35rem; padding:.65rem .95rem; color:#fff !important; font-size:.92rem; font-weight:800; }
.warehouse-order-details-page__status-pill :deep(.p-tag-label) { color:#fff; }
.warehouse-order-details-page__deadline { display: grid; grid-template-columns: 52px minmax(0,1fr); gap: .75rem; align-items: center; margin-bottom: 1rem; border: 1px solid #fde68a; border-radius: 8px; padding: .85rem; background: #fffbeb; color: #92400e; }
.warehouse-order-details-page__deadline.is-ok { border-color:#bbf7d0; background:#f0fdf4; color:#166534; }
.warehouse-order-details-page__deadline.is-danger { border-color:#fecaca; background:#fef2f2; color:#991b1b; }
.warehouse-order-details-page__deadline.is-muted { border-color:var(--warehouse-detail-border-soft); background:#f7f9fc; color:var(--warehouse-detail-muted); }
.warehouse-order-details-page__deadline > span { display:grid; place-items:center; width:52px; height:52px; border:1px solid currentColor; border-radius:8px; background:rgb(255 255 255 / 68%); }
.warehouse-order-details-page__deadline small { display:block; font-size:.78rem; font-weight:800; text-transform:uppercase; }
.warehouse-order-details-page__deadline strong { display:block; margin-top:.15rem; font-size:1.35rem; line-height:1; }
.warehouse-order-details-page__deadline p { margin:.3rem 0 0; font-size:.78rem; font-weight:800; }
.warehouse-order-details-page__stats-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.75rem; }
.warehouse-order-details-page__stats-grid article { display:grid; grid-template-columns:52px minmax(0,1fr); gap:.75rem; align-items:center; border:1px solid var(--warehouse-detail-border-soft); border-radius:8px; padding:.85rem; background:#f7f9fc; }
.warehouse-order-details-page__stats-grid article > span { display:grid; place-items:center; width:52px; height:52px; border:1px solid var(--warehouse-detail-border-soft); border-radius:8px; background:#fff; color:var(--warehouse-detail-text); }
.warehouse-order-details-page__stats-grid strong { display:block; font-size:1.35rem; line-height:1; }
.warehouse-order-details-page__stats-grid small { display:block; margin-top:.25rem; color:var(--warehouse-detail-muted); font-size:.78rem; font-weight:700; }
.warehouse-order-details-page__tabs { display:flex; gap:.4rem; padding:.75rem 1rem 0; border-bottom:1px solid var(--warehouse-detail-border-soft); overflow-x:auto; }
.warehouse-order-details-page__tab { min-height:38px; display:inline-flex; align-items:center; justify-content:center; gap:.4rem; border:1px solid transparent; border-bottom:0; border-radius:8px 8px 0 0; padding:.55rem .8rem; background:transparent; color:var(--warehouse-detail-muted); font:inherit; font-size:.86rem; font-weight:800; cursor:pointer; white-space:nowrap; transition:background .15s ease, color .15s ease, border-color .15s ease; }
.warehouse-order-details-page__tab:hover { background:#f7f9fc; color:var(--warehouse-detail-text); }
.warehouse-order-details-page__tab.is-active { border-color:var(--warehouse-detail-border-soft); background:#fff; color:var(--warehouse-detail-text); }
.warehouse-order-details-page__filters { display:grid; grid-template-columns:minmax(220px,1fr) repeat(2,minmax(170px,auto)) auto; gap:.65rem; align-items:center; margin:1rem; border:1px solid var(--warehouse-detail-border-soft); border-radius:8px; padding:.75rem; background:#f7f9fc; }
.warehouse-order-details-page__filters > label { display:flex; align-items:center; gap:.5rem; min-width:0; border:1px solid var(--warehouse-detail-border); border-radius:8px; padding:0 .7rem; background:#fff; }
.warehouse-order-details-page__filters :deep(.p-inputtext) { width:100%; min-width:0; border:0; box-shadow:none; background:transparent; font-weight:700; }
.warehouse-order-details-page__filters > span { color:var(--warehouse-detail-muted); font-size:.82rem; font-weight:800; white-space:nowrap; }
.warehouse-order-details-page__table-wrap { overflow:auto; margin:0 1rem 1rem; border:1px solid var(--warehouse-detail-border-soft); border-radius:8px; }
.warehouse-order-details-page__empty-state { display:grid; place-items:center; gap:.45rem; min-height:220px; margin:0 1rem 1rem; border:1px dashed var(--warehouse-detail-border); border-radius:8px; padding:2rem 1rem; color:var(--warehouse-detail-muted); text-align:center; }
.warehouse-order-details-page__empty-state svg { color:#94a3b8; }
.warehouse-order-details-page__empty-state strong { color:var(--warehouse-detail-text); }
.warehouse-order-details-page__empty-state span { max-width:360px; font-size:.86rem; font-weight:700; line-height:1.4; }
.warehouse-order-details-page__department-table { width:100%; min-width:820px; border-collapse:collapse; }
.warehouse-order-details-page__department-table th, .warehouse-order-details-page__department-table td { padding:.72rem .8rem; border-bottom:1px solid var(--warehouse-detail-border-soft); text-align:left; vertical-align:middle; }
.warehouse-order-details-page__department-table th { background:#f7f9fc; color:var(--warehouse-detail-muted); font-size:.76rem; text-transform:uppercase; }
.warehouse-order-details-page__department-table tr:last-child td { border-bottom:0; }
.warehouse-order-details-page__department-table :deep(.p-progressbar) { width:min(180px,100%); height:7px; margin-top:.4rem; }
.warehouse-order-details-page__state { display:grid; place-items:center; gap:10px; min-height:300px; color:var(--warehouse-detail-muted); }
@media (max-width: 760px) {
  .warehouse-order-details-page__status-toolbar { grid-template-columns:1fr; }
  .warehouse-order-details-page__detail-actions { justify-content:flex-start; }
  .warehouse-order-details-page__stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .warehouse-order-details-page__filters { grid-template-columns:1fr 1fr; }
}
@media (max-width: 640px) {
  .warehouse-order-details-page__stats-grid, .warehouse-order-details-page__filters { grid-template-columns:1fr; }
}
</style>
