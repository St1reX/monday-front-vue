<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Boxes,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  FilterX,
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
import AnimatedProgressBar from '@/components/common/AnimatedProgressBar.vue'
import AppFilterBar from '@/components/layout/AppFilterBar.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { warehouseAccess } from '@/constants/access'
import {
  warehouseOrderStatusCodes,
  warehouseOrderTypeLabel,
  warehouseOrderTypes,
} from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'
import { getAcronym } from '@/utils/formatting/stringUtils'
import { getStatusColor } from '@/utils/styles/statusUtils'
import WarehouseOrderImportDialog from './components/WarehouseOrderImportDialog.vue'
import WarehouseOrderMergeDialog from './components/WarehouseOrderMergeDialog.vue'
import { useWarehouseOrderProgress } from './composables/useWarehouseOrderProgress'
import { useWarehouseOrdersPage } from './composables/useWarehouseOrdersPage'
import { useWarehouseOrderSocket } from '../sockets/useWarehouseOrderSocket'

type SortKey = 'order' | 'deadline' | 'status' | 'progress' | 'logistics'

const {
  clearFilters,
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
const { canAccess } = useRequireAccess()
const canWriteWarehouse = computed(() => canAccess(warehouseAccess.write))
const canManageWarehouse = computed(() => canAccess(warehouseAccess.manage))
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
    <AppPageHeader
      eyebrow="Magazyn"
      title="Lista zamówień"
      description="Aktywne zamówienia, postęp produkcji i logistyki."
      :icon="Boxes"
    >
      <template #actions>
        <WarehouseOrderImportDialog v-if="canWriteWarehouse" @created="loadPageData" />
        <WarehouseOrderMergeDialog v-if="canManageWarehouse" @merged="loadPageData" />
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadPageData"
          ><RefreshCw :size="18"
        /></Button>
      </template>
    </AppPageHeader>
    <AppStatistics
      aria-label="Podsumowanie zamówień"
      :items="[
        { icon: Boxes, label: 'Widoczne zamówienia', value: overview.total },
        { icon: Package, label: `${warehouseOrderTypeLabel(warehouseOrderTypes.small)} zamówienia`, value: overview.small },
        { icon: RefreshCw, label: 'W trakcie zbierania', value: overview.collecting },
        { icon: Timer, label: 'Po terminie', value: overview.overdue, attention: overview.overdue > 0 },
      ]"
    />
    <section class="warehouse-orders-page__workspace">
      <div class="warehouse-orders-page__workspace-header">
        <div>
          <h2>Zamówienia</h2>
          <p>Filtruj listę i otwórz zamówienie, aby przejść do obsługi.</p>
        </div>
        <span>{{ sortedOrders.length }} wynik{{ sortedOrders.length === 1 ? '' : 'ów' }}</span>
      </div>
      <AppFilterBar class="warehouse-orders-page__filters" aria-label="Filtry zamówień">
        <template #search>
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po numerze, firmie lub statusie" />
        </template>
        <Select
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
        <template #actions>
          <Button
            type="button"
            severity="secondary"
            outlined
            title="Wyczyść filtry"
            aria-label="Wyczyść filtry"
            @click="clearFilters"
          >
            <FilterX :size="17" />
          </Button>
        </template>
      </AppFilterBar>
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
                    :fallback-text="getAcronym(order.company || order.orderNumber, 3)"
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
                    <div v-if="order.noContainers || order.invertedPacking" class="warehouse-order-mode-badges">
                      <span v-if="order.noContainers" class="warehouse-order-mode-badge">
                        <PackageX :size="13" /> {{ order.isSmallOrder ? 'Bez paczek' : 'Bez palet' }}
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
                <span v-if="order.allDepartmentOrdersReady" class="warehouse-departments-ready-badge">
                  Wszystkie działy gotowe
                </span>
                <span
                  class="compact-status-pill"
                  :style="{ backgroundColor: getStatusColor(order.status) }"
                  >{{ order.status.label }}</span
                >
              </td>
              <td class="warehouse-compact-progress">
                <div class="warehouse-progress-line">
                  <AnimatedProgressBar
                    :value="orderProgress(order).percent"
                    :color="getStatusColor(order.status)"
                    aria-label="Postęp zamówienia"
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
                      ><AnimatedProgressBar
                        :value="item.percent"
                        :color="item.color"
                        height="100%"
                        :rounded="false"
                        :aria-label="`Postęp działu ${item.label}`"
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
                :style="{ color: getStatusColor(order.status) }"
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
.warehouse-orders-page__workspace {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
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
  border-radius: var(--app-radius-pill);
  padding: 0.34rem 0.62rem;
  background: var(--app-primary-bg);
  color: var(--app-primary);
  font-size: 0.78rem;
  font-weight: 800;
}
.warehouse-orders-page__filters {
  border-top: 1px solid var(--app-border);
  border-bottom: 1px solid var(--app-border);
  padding: 12px 20px;
  background: var(--app-bg);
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
  background: var(--app-bg);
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
  background: var(--app-surface-tinted);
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
  border-radius: var(--app-radius-sm);
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  box-shadow: 0 2px 8px rgba(26, 43, 68, 0.08);
  color: var(--app-text-muted);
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
  border: 1px solid var(--app-warning-border);
  border-radius: var(--app-radius-pill);
  padding: 0.16rem 0.42rem;
  background: var(--app-warning-bg);
  color: var(--app-warning-strong);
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
.warehouse-departments-ready-badge {
  display: flex;
  width: fit-content;
  margin: 0 auto 0.35rem;
  border: 1px solid var(--app-success-border);
  border-radius: var(--app-radius-pill);
  padding: 0.14rem 0.42rem;
  background: var(--app-success-bg);
  color: var(--app-success-strong);
  font-size: 0.66rem;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
}
.compact-status-pill {
  display: inline-flex;
  min-width: 118px;
  max-width: 150px;
  justify-content: center;
  border-radius: var(--app-radius-md);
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
  background: var(--app-surface-muted);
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
  border-radius: var(--app-radius-sm);
  padding-block: 0.22rem;
  background: var(--app-success-bg);
  box-shadow: inset 0 0 0 1px var(--app-success-border);
}
.warehouse-progress-department i {
  width: 7px;
  height: 7px;
  border-radius: var(--app-radius-pill);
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
  .warehouse-orders-page__workspace-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
@media (max-width: 480px) {
  .warehouse-orders-page__workspace-header {
    padding-inline: 14px;
  }

  .warehouse-orders-page__filters {
    padding-inline: 14px;
  }
}
</style>
