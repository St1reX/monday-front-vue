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
  Timer,
} from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'

import AppImage from '@/components/common/AppImage.vue'
import {
  warehouseOrderStatusCodes,
  warehouseOrderTypeLabel,
  warehouseOrderTypes,
} from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'
import WarehouseProgressBar from './components/WarehouseProgressBar.vue'
import WarehouseOrderImportDialog from './components/WarehouseOrderImportDialog.vue'
import { useWarehouseOrderProgress } from './composables/useWarehouseOrderProgress'
import { useWarehouseOrdersPage } from './composables/useWarehouseOrdersPage'
import { useWarehouseOrderSocket } from '../sockets/useWarehouseOrderSocket'

type SortKey = 'order' | 'deadline' | 'status' | 'progress' | 'logistics'

const {
  filteredOrders,
  getCompanyPhoto,
  isPageLoadingVisible,
  loadPageData,
  search,
  selectedOrderType,
  selectedStatus,
  statusOptions,
} = useWarehouseOrdersPage()
useWarehouseOrderSocket({
  page: 'warehouse-orders',
  refresh: () => loadPageData(),
})
const orderTypeOptions = [
  {
    label: `Zamówienia ${warehouseOrderTypeLabel(warehouseOrderTypes.bulk).toLowerCase()}`,
    value: warehouseOrderTypes.bulk,
  },
  {
    label: `Zamówienia ${warehouseOrderTypeLabel(warehouseOrderTypes.small).toLowerCase()}`,
    value: warehouseOrderTypes.small,
  },
  {
    label: `Zamówienia ${warehouseOrderTypeLabel(warehouseOrderTypes.internal).toLowerCase()}`,
    value: warehouseOrderTypes.internal,
  },
]
const sortKey = ref<SortKey | null>(null)
const sortDirection = ref<'asc' | 'desc'>('asc')
const router = useRouter()
const { logisticsProgress, orderProgress, progressSegments } = useWarehouseOrderProgress()

const overview = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return {
    total: filteredOrders.value.length,
    small: filteredOrders.value.filter((order) => order.isSmallOrder).length,
    collecting: filteredOrders.value.filter(
      (order) => order.status.code === warehouseOrderStatusCodes.collecting,
    ).length,
    overdue: filteredOrders.value.filter((order) => {
      if (!order.dateTo || order.status.code === warehouseOrderStatusCodes.shipped) return false

      const deadline = new Date(order.dateTo)
      deadline.setHours(0, 0, 0, 0)
      return !Number.isNaN(deadline.getTime()) && deadline < today
    }).length,
  }
})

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
          <span class="warehouse-orders-page__eyebrow">Magazyn</span>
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
    <section class="warehouse-orders-page__metrics" aria-label="Podsumowanie zamówień">
      <article>
        <span><Boxes :size="19" /></span>
        <div><small>Widoczne zamówienia</small><strong>{{ overview.total }}</strong></div>
      </article>
      <article>
        <span><Package :size="19" /></span>
        <div><small>{{ warehouseOrderTypeLabel(warehouseOrderTypes.small) }} zamówienia</small><strong>{{ overview.small }}</strong></div>
      </article>
      <article>
        <span><RefreshCw :size="19" /></span>
        <div><small>W trakcie zbierania</small><strong>{{ overview.collecting }}</strong></div>
      </article>
      <article :class="{ 'is-attention': overview.overdue > 0 }">
        <span><Timer :size="19" /></span>
        <div><small>Po terminie</small><strong>{{ overview.overdue }}</strong></div>
      </article>
    </section>
    <section class="warehouse-orders-page__workspace">
      <div class="warehouse-orders-page__workspace-header">
        <div>
          <h2>Zamówienia</h2>
          <p>Filtruj listę i otwórz zamówienie, aby przejść do obsługi.</p>
        </div>
        <span>{{ sortedOrders.length }} wynik{{ sortedOrders.length === 1 ? '' : 'ów' }}</span>
      </div>
      <div class="warehouse-orders-page__filters" aria-label="Filtry zamówień">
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
      </div>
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
                  <AppImage
                    class="company-mark"
                    :source="getCompanyPhoto(order.company)"
                    :alt="`Logo ${order.company || order.orderNumber}`"
                    :fallback-text="companyInitials(order)"
                    fit="contain"
                  />
                  <div class="warehouse-compact-name-wrap">
                    <div class="warehouse-compact-name">
                      {{ order.company || order.orderNumber }}
                    </div>
                    <div class="warehouse-compact-subname">
                      {{ warehouseOrderTypeLabel(order.orderType) }} •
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
                  v-if="progressSegments(order).length"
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
  gap: 18px;
}
.warehouse-orders-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 24px;
  border: 1px solid #dfe7f0;
  border-radius: 14px;
  background: linear-gradient(120deg, #fff 0%, #f7faff 100%);
  box-shadow: 0 10px 24px rgb(15 23 42 / 5%);
}
.warehouse-orders-page__toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.warehouse-orders-page__toolbar h1 {
  margin: 4px 0 0;
  color: var(--app-text);
  font-size: clamp(1.45rem, 2vw, 1.75rem);
  letter-spacing: -0.025em;
  font-weight: 950;
}
.warehouse-orders-page__title {
  display: flex;
  align-items: center;
  gap: 14px;
}
.warehouse-orders-page__title-mark {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: var(--app-primary);
  color: var(--color-white);
  box-shadow: 0 8px 16px color-mix(in srgb, var(--app-primary) 26%, transparent);
}
.warehouse-orders-page__eyebrow {
  color: var(--app-primary);
  font-size: 0.76rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.warehouse-orders-page__title p {
  margin: 6px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}
.warehouse-orders-page__metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.warehouse-orders-page__metrics article {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  min-height: 82px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.85rem 0.95rem;
  background: #fff;
  box-shadow: 0 4px 12px rgb(15 23 42 / 3%);
}
.warehouse-orders-page__metrics article > span {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 10px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}
.warehouse-orders-page__metrics article small,
.warehouse-orders-page__metrics article strong {
  display: block;
}
.warehouse-orders-page__metrics article small {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}
.warehouse-orders-page__metrics article strong {
  margin-top: 0.15rem;
  color: var(--app-text);
  font-size: 1.4rem;
  line-height: 1;
}
.warehouse-orders-page__metrics article.is-attention > span {
  background: #fff1f2;
  color: #be123c;
}
.warehouse-orders-page__metrics article.is-attention strong {
  color: #be123c;
}
.warehouse-orders-page__workspace {
  overflow: hidden;
  border: 1px solid #dfe7f0;
  border-radius: 14px;
  background: var(--color-white);
  box-shadow: 0 12px 28px rgb(15 23 42 / 7%);
}
.warehouse-orders-page__workspace-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 18px 20px 14px;
}
.warehouse-orders-page__workspace-header h2,
.warehouse-orders-page__workspace-header p {
  margin: 0;
}
.warehouse-orders-page__workspace-header h2 {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 900;
}
.warehouse-orders-page__workspace-header p {
  margin-top: 0.25rem;
  color: var(--app-text-muted);
  font-size: 0.83rem;
  font-weight: 650;
}
.warehouse-orders-page__workspace-header > span {
  flex: 0 0 auto;
  border-radius: 999px;
  padding: 0.34rem 0.62rem;
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.78rem;
  font-weight: 800;
}
.warehouse-orders-page__filters {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(170px, 240px) minmax(170px, 240px);
  gap: 10px;
  border-top: 1px solid #edf1f6;
  border-bottom: 1px solid #edf1f6;
  padding: 12px 20px;
  background: #fafcff;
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
  background: #f8fafc;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 800;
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
  background: #f8fbff;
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
  .warehouse-orders-page__toolbar,
  .warehouse-orders-page__workspace-header {
    align-items: flex-start;
    flex-direction: column;
  }
  .warehouse-orders-page__metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .warehouse-orders-page__filters {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 480px) {
  .warehouse-orders-page__toolbar {
    padding: 18px;
  }
  .warehouse-orders-page__metrics {
    grid-template-columns: 1fr;
  }
  .warehouse-orders-page__workspace-header,
  .warehouse-orders-page__filters {
    padding-inline: 14px;
  }
}
</style>
