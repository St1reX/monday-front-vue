<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Boxes,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Package,
  PackageX,
  RefreshCw,
  RotateCcw,
  Search,
} from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseOrderTypes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehouseOrder } from '@/types/warehouse/types/warehouse.response.types'
import WarehouseProgressBar from './components/WarehouseProgressBar.vue'
import WarehouseOrderImportDialog from './components/WarehouseOrderImportDialog.vue'
import { useWarehouseOrderProgress } from './composables/useWarehouseOrderProgress'
import { useWarehouseOrdersPage } from './composables/useWarehouseOrdersPage'

type SortKey = 'order' | 'deadline' | 'status' | 'progress' | 'logistics'

const {
  filteredOrders,
  isPageLoadingVisible,
  loadPageData,
  search,
  selectedOrderType,
  selectedStatus,
  statusOptions,
} = useWarehouseOrdersPage()
const orderTypeOptions = [
  { label: 'Zamówienia normalne', value: warehouseOrderTypes.bulk },
  { label: 'Zamówienia małe', value: warehouseOrderTypes.small },
]
const sortKey = ref<SortKey | null>(null)
const sortDirection = ref<'asc' | 'desc'>('asc')
const router = useRouter()
const { logisticsProgress, orderProgress, progressSegments } = useWarehouseOrderProgress()

const sortedOrders = computed(() => {
  if (!sortKey.value) return filteredOrders.value
  return [...filteredOrders.value].sort((left, right) => {
    const direction = sortDirection.value === 'asc' ? 1 : -1
    const leftValue = getSortValue(left, sortKey.value!)
    const rightValue = getSortValue(right, sortKey.value!)
    if (typeof leftValue === 'number' && typeof rightValue === 'number')
      return (leftValue - rightValue) * direction
    return String(leftValue).localeCompare(String(rightValue), 'pl', { numeric: true }) * direction
  })
})

function formatDate(value: string | null, options: Intl.DateTimeFormatOptions): string {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat('pl-PL', options).format(date)
    : '-'
}
function getSortValue(order: WarehouseOrder, key: SortKey): number | string {
  if (key === 'order') return (order.company || '') + ' ' + order.orderNumber
  if (key === 'deadline')
    return order.dateTo ? new Date(order.dateTo).getTime() : Number.MAX_SAFE_INTEGER
  if (key === 'status') return order.status.label
  return key === 'progress' ? orderProgress(order).percent : logisticsProgress(order).percent
}
function toggleSort(nextSortKey: SortKey): void {
  if (sortKey.value === nextSortKey) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
    return
  }
  sortKey.value = nextSortKey
  sortDirection.value = 'asc'
}
function sortIcon(column: SortKey) {
  return sortKey.value !== column
    ? ChevronsUpDown
    : sortDirection.value === 'asc'
      ? ChevronUp
      : ChevronDown
}
function companyInitials(order: WarehouseOrder): string {
  return (order.company || order.orderNumber)
    .split(/[\s-]+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 3)
    .toUpperCase()
}

function openOrder(order: WarehouseOrder): void {
  void router.push({ name: 'warehouse-order-details', params: { id: order.id } })
}

function openDepartmentOrder(
  event: MouseEvent | KeyboardEvent,
  item: { departmentOrderId: number | null; departmentSlug: string | null },
): void {
  if (!item.departmentOrderId || !item.departmentSlug) return

  event.preventDefault()
  event.stopPropagation()
  void router.push({
    name: 'orders-details',
    params: { department: item.departmentSlug, id: item.departmentOrderId },
  })
}
</script>

<template>
  <main class="warehouse-orders-page">
    <section class="warehouse-orders-page__toolbar">
      <div class="warehouse-orders-page__title">
        <span class="warehouse-orders-page__title-mark"><Boxes :size="23" /></span>
        <div>
          <Tag value="Magazyn" />
          <h1>Lista zamówień</h1>
          <p>Aktywne zamówienia, postęp produkcji i logistyki.</p>
        </div>
      </div>
      <div class="warehouse-orders-page__toolbar-actions">
        <WarehouseOrderImportDialog @created="loadPageData" />
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadPageData"
          ><RefreshCw :size="18"
        /></Button>
      </div>
    </section>
    <section class="warehouse-orders-page__filters" aria-label="Filtry zamówień">
      <span class="warehouse-orders-page__search"
        ><Search :size="17" /><InputText
          v-model="search"
          placeholder="Szukaj po numerze, firmie lub statusie" /></span
      ><Select
        v-model="selectedStatus"
        :options="statusOptions"
        option-label="label"
        option-value="value"
        placeholder="Status"
        show-clear
      /><Select
        v-model="selectedOrderType"
        :options="orderTypeOptions"
        option-label="label"
        option-value="value"
        placeholder="Typ zamówienia"
        show-clear
      />
    </section>
    <section class="warehouse-compact-shell">
      <div v-if="isPageLoadingVisible" class="warehouse-orders-page__state">
        <ProgressSpinner /><span>Ładuję zamówienia magazynowe...</span>
      </div>
      <div v-else class="warehouse-compact-table-wrap">
        <table class="warehouse-compact-table">
          <thead>
            <tr>
              <th>
                <button type="button" class="warehouse-sort-button" @click="toggleSort('order')">
                  Kontrahent / Zamówienie <component :is="sortIcon('order')" :size="15" />
                </button>
              </th>
              <th>
                <button type="button" class="warehouse-sort-button" @click="toggleSort('deadline')">
                  Termin <component :is="sortIcon('deadline')" :size="15" />
                </button>
              </th>
              <th>
                <button type="button" class="warehouse-sort-button" @click="toggleSort('status')">
                  Status <component :is="sortIcon('status')" :size="15" />
                </button>
              </th>
              <th>
                <button type="button" class="warehouse-sort-button" @click="toggleSort('progress')">
                  Postęp <component :is="sortIcon('progress')" :size="15" />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  class="warehouse-sort-button"
                  @click="toggleSort('logistics')"
                >
                  Typ / logistyka <component :is="sortIcon('logistics')" :size="15" />
                </button>
              </th>
              <th aria-label="Otwórz" />
            </tr>
          </thead>
          <tbody>
            <tr v-if="sortedOrders.length === 0">
              <td colspan="6" class="warehouse-compact-empty">
                Brak zamówień pasujących do filtrów.
              </td>
            </tr>
            <tr
              v-for="order in sortedOrders"
              :key="order.id"
              class="warehouse-compact-row"
              tabindex="0"
              @click="openOrder(order)"
              @keydown.enter="openOrder(order)"
            >
              <td>
                <div class="warehouse-compact-element">
                  <span class="company-mark">{{ companyInitials(order) }}</span>
                  <div class="warehouse-compact-name-wrap">
                    <div class="warehouse-compact-name">
                      {{ order.company || order.orderNumber }}
                    </div>
                    <div class="warehouse-compact-subname">
                      {{ order.isSmallOrder ? 'Małe' : 'Normalne' }} •
                      {{
                        formatDate(order.createdAt, {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })
                      }}
                    </div>
                    <div v-if="order.noPallets || order.invertedPacking" class="warehouse-order-mode-badges">
                      <span v-if="order.noPallets" class="warehouse-order-mode-badge" title="Zbieranie bez palet">
                        <PackageX :size="13" /> Bez palet
                      </span>
                      <span v-if="order.invertedPacking" class="warehouse-order-mode-badge" title="Tryb odwróconego zbierania">
                        <RotateCcw :size="13" /> Inwersja pakowania
                      </span>
                    </div>
                  </div>
                </div>
              </td>
              <td class="warehouse-compact-date">
                <CalendarDays :size="17" /><span>{{
                  formatDate(order.dateTo, { day: 'numeric', month: 'short' })
                }}</span>
              </td>
              <td class="warehouse-compact-status">
                <span
                  class="compact-status-pill"
                  :style="{ backgroundColor: order.status.color || '#607086' }"
                  >{{ order.status.label }}</span
                >
              </td>
              <td class="warehouse-compact-progress">
                <div class="warehouse-progress-line">
                  <WarehouseProgressBar
                    :value="orderProgress(order).percent"
                    :color="order.status.color || '#607086'"
                  /><strong>{{ orderProgress(order).percent }}%</strong>
                </div>
                <div class="warehouse-progress-caption">
                  Produkty {{ orderProgress(order).ready }} / {{ orderProgress(order).total }}
                </div>
                <div
                  v-if="!order.isSmallOrder"
                  class="warehouse-progress-departments"
                  :style="{ '--department-count': progressSegments(order).length }"
                >
                  <div class="warehouse-progress-segments">
                    <span
                      v-for="item in progressSegments(order)"
                      :key="item.id"
                      :class="{
                        'needs-ready-approval': item.needsReadyApproval,
                        'is-clickable': Boolean(item.departmentOrderId),
                      }"
                      :role="item.departmentOrderId ? 'link' : undefined"
                      :tabindex="item.departmentOrderId ? 0 : undefined"
                      :title="`${item.label}: ${item.ready} / ${item.total}`"
                      @click="openDepartmentOrder($event, item)"
                      @keydown.enter="openDepartmentOrder($event, item)"
                      @keydown.space="openDepartmentOrder($event, item)"
                      ><i :style="{ width: `${item.percent}%`, backgroundColor: item.color }"
                    /></span>
                  </div>
                  <div class="warehouse-progress-department-list">
                    <span
                      v-for="item in progressSegments(order)"
                      :key="item.id"
                      class="warehouse-progress-department"
                      :class="{
                        'is-complete': item.isComplete,
                        'needs-ready-approval': item.needsReadyApproval,
                        'is-clickable': Boolean(item.departmentOrderId),
                      }"
                      :role="item.departmentOrderId ? 'link' : undefined"
                      :tabindex="item.departmentOrderId ? 0 : undefined"
                      @click="openDepartmentOrder($event, item)"
                      @keydown.enter="openDepartmentOrder($event, item)"
                      @keydown.space="openDepartmentOrder($event, item)"
                      ><i :style="{ backgroundColor: item.color }" /><span>{{ item.label }}</span
                      ><strong>{{ item.ready }} / {{ item.total }}</strong></span
                    >
                  </div>
                </div>
              </td>
              <td
                class="warehouse-compact-pallets"
                :style="{ color: order.status.color || '#607086' }"
              >
                <component :is="order.isSmallOrder ? Package : Boxes" :size="18" /><strong
                  >{{ logisticsProgress(order).ready }} /
                  {{ logisticsProgress(order).total }}</strong
                >
              </td>
              <td class="warehouse-compact-open">
                <button
                  type="button"
                  :aria-label="`Otwórz ${order.orderNumber}`"
                  @click.stop="openOrder(order)"
                >
                  ›
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>

<style scoped>
.warehouse-orders-page {
  display: grid;
  gap: 16px;
}
.warehouse-orders-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
}
.warehouse-orders-page__toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.warehouse-orders-page__toolbar h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
}
.warehouse-orders-page__title {
  display: flex;
  align-items: center;
  gap: 14px;
}
.warehouse-orders-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}
.warehouse-orders-page__title p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}
.warehouse-orders-page__filters {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(170px, 240px) minmax(170px, 240px);
  gap: 10px;
}
.warehouse-orders-page__search {
  position: relative;
  display: flex;
  align-items: center;
}
.warehouse-orders-page__search svg {
  position: absolute;
  z-index: 1;
  left: 12px;
  color: var(--app-text-muted);
}
.warehouse-orders-page__search :deep(input) {
  width: 100%;
  padding-left: 38px;
}
.warehouse-compact-shell {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.08);
}
.warehouse-compact-table-wrap {
  overflow-x: auto;
}
.warehouse-compact-table {
  width: 100%;
  min-width: 1240px;
  border-collapse: collapse;
  color: var(--app-text-soft);
  font-size: 0.86rem;
}
.warehouse-compact-table th,
.warehouse-compact-table td {
  padding: 0.52rem 0.75rem;
  border-right: 1px solid var(--app-border);
  border-bottom: 1px solid var(--app-border);
  vertical-align: middle;
}
.warehouse-compact-table th {
  background: var(--color-neutral-50);
  font-size: 0.78rem;
  text-align: center;
}
.warehouse-compact-table th:last-child,
.warehouse-compact-table td:last-child {
  border-right: 0;
}
.warehouse-compact-table tr:last-child td {
  border-bottom: 0;
}
.warehouse-compact-table th:nth-child(1) {
  width: 270px;
}
.warehouse-compact-table th:nth-child(2) {
  width: 120px;
}
.warehouse-compact-table th:nth-child(3) {
  width: 170px;
}
.warehouse-compact-table th:nth-child(4) {
  width: 560px;
}
.warehouse-compact-table th:nth-child(5) {
  width: 120px;
}
.warehouse-compact-row:hover {
  background: var(--color-neutral-50);
}
.warehouse-sort-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--app-text-soft);
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}
.warehouse-compact-element {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 0.72rem;
  min-width: 0;
}
.company-mark {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--app-primary);
  color: var(--color-white);
  font-size: 0.78rem;
  font-weight: 900;
}
.warehouse-compact-name-wrap {
  min-width: 0;
}
.warehouse-compact-name {
  overflow: hidden;
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-compact-subname,
.warehouse-progress-caption {
  margin-top: 0.28rem;
  color: var(--app-text-muted);
  font-weight: 700;
}
.warehouse-order-mode-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.4rem;
}
.warehouse-order-mode-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border: 1px solid #fed7aa;
  border-radius: 999px;
  padding: 0.16rem 0.42rem;
  background: #fff7ed;
  color: #9a3412;
  font-size: 0.68rem;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
}
.warehouse-compact-date {
  width: 112px;
  color: var(--app-text-muted);
  font-size: 1rem;
  font-weight: 700;
  text-align: center;
  white-space: nowrap;
}

.warehouse-compact-date svg {
  margin-right: 0.45rem;
  vertical-align: middle;
}
.warehouse-compact-status {
  min-width: 170px;
  text-align: center;
}
.compact-status-pill {
  display: inline-flex;
  min-width: 118px;
  max-width: 150px;
  justify-content: center;
  border-radius: 8px;
  padding: 0.55rem 0.72rem;
  color: var(--color-white);
  font-size: 0.82rem;
  font-weight: 800;
  line-height: 1.12;
}
.warehouse-compact-progress {
  min-width: 520px;
  width: 46%;
}
.warehouse-progress-line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 46px;
  align-items: center;
  gap: 0.65rem;
}
.warehouse-progress-line strong {
  color: var(--app-text);
}
.warehouse-progress-departments {
  margin-top: 0.62rem;
}
.warehouse-progress-segments {
  display: grid;
  grid-template-columns: repeat(var(--department-count), minmax(0, 1fr));
  column-gap: 12px;
  height: 20px;
}
.warehouse-progress-segments span {
  min-width: 0;
  height: 100%;
  background: #e9edf5;
}

.warehouse-progress-segments span > i {
  display: block;
  height: 100%;
}
.warehouse-progress-segments span.is-clickable,
.warehouse-progress-department.is-clickable {
  cursor: pointer;
}
.warehouse-progress-segments span.is-clickable:focus-visible,
.warehouse-progress-department.is-clickable:focus-visible {
  outline: 2px solid var(--app-primary);
  outline-offset: 3px;
}
.warehouse-progress-segments span.needs-ready-approval,
.warehouse-progress-department.needs-ready-approval {
  animation: warehouse-ready-approval-pulse 1.25s ease-in-out infinite;
}
.warehouse-progress-department-list {
  display: grid;
  grid-template-columns: repeat(var(--department-count), minmax(0, 1fr));
  column-gap: 12px;
  margin-top: 0.5rem;
}
.warehouse-progress-department {
  display: grid;
  grid-template-columns: 1fr;
  justify-items: center;
  gap: 0.18rem;
  padding: 0 0.35rem;
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.25;
  text-align: center;
}
.warehouse-progress-department.is-complete {
  border-radius: 7px;
  padding-block: 0.22rem;
  background: #ecfdf3;
  box-shadow: inset 0 0 0 1px #bbf7d0;
}
.warehouse-progress-department i {
  width: 7px;
  height: 7px;
  border-radius: 999px;
}
.warehouse-progress-department span,
.warehouse-progress-department strong {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-progress-department strong {
  color: var(--app-text);
  font-weight: 800;
}
.warehouse-compact-pallets {
  width: 118px;
  text-align: center;
  font-size: 1rem;
}
.warehouse-compact-pallets svg {
  margin-right: 0.55rem;
  vertical-align: middle;
}
.warehouse-compact-open {
  width: 42px;
  color: var(--app-text);
  font-size: 1.6rem;
  text-align: center;
}
.warehouse-compact-open button {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
}
.warehouse-compact-empty {
  padding: 1.35rem;
  color: var(--app-text-muted);
  text-align: center;
  font-weight: 700;
}
.warehouse-orders-page__state {
  min-height: 280px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}
@keyframes warehouse-ready-approval-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.52;
  }
}
@media (max-width: 800px) {
  .warehouse-orders-page__filters {
    grid-template-columns: 1fr;
  }
}
</style>
