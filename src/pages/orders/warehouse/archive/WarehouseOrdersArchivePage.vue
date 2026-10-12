<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Archive,
  ArrowUpRight,
  Building2,
  CalendarClock,
  ClipboardList,
  Eraser,
  RefreshCw,
  Search,
  UsersRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import InputText from 'primevue/inputtext'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { warehouseOrderTypeLabel } from '@/constants/warehouse/warehouseWorkflow.const'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'

const router = useRouter()
const loader = useLoadSpinner()
const orders = ref<WarehouseOrder[]>([])
const search = ref('')
const selectedCompany = ref<string | null>(null)
const selectedStatus = ref<string | null>(null)
const selectedDateRange = ref<Date[] | null>(null)
const isLoading = computed(() => loader.isVisible.value)

const companyOptions = computed(() =>
  [
    ...new Set(
      orders.value
        .map((order) => order.company)
        .filter((company): company is string => Boolean(company)),
    ),
  ].sort((left, right) => left.localeCompare(right, 'pl')),
)
const statusOptions = computed(() => [
  ...new Map(
    orders.value.map((order) => [
      order.status.code,
      { label: order.status.label, value: order.status.code },
    ]),
  ).values(),
])
const filteredOrders = computed(() => {
  const phrase = search.value.trim().toLocaleLowerCase('pl-PL')
  const [dateFrom, dateTo] = selectedDateRange.value ?? []

  return orders.value.filter((order) => {
    const archivedAt = order.archivedAt ? new Date(order.archivedAt) : null
    const searchable = [
      order.orderNumber,
      order.company,
      order.status.label,
      warehouseOrderTypeLabel(order.orderType),
    ]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase('pl-PL')
    const matchesDateFrom = !dateFrom || (archivedAt && archivedAt >= startOfDay(dateFrom))
    const matchesDateTo = !dateTo || (archivedAt && archivedAt <= endOfDay(dateTo))

    return (
      (!phrase || searchable.includes(phrase)) &&
      (!selectedCompany.value || order.company === selectedCompany.value) &&
      (!selectedStatus.value || order.status.code === selectedStatus.value) &&
      matchesDateFrom &&
      matchesDateTo
    )
  }).sort((left, right) => {
    return new Date(right.archivedAt ?? 0).getTime() - new Date(left.archivedAt ?? 0).getTime()
  })
})
const archivedQuantity = computed(() =>
  orders.value.reduce((total, order) => total + order.counts.totalQuantity, 0),
)
const latestArchiveDate = computed(() =>
  [...orders.value].sort((left, right) => {
    return new Date(right.archivedAt ?? 0).getTime() - new Date(left.archivedAt ?? 0).getTime()
  })[0]?.archivedAt ?? null,
)

onMounted(() => void loadOrders())

async function loadOrders(): Promise<void> {
  await loader.run(async () => {
    orders.value = await warehouseApiClient.getOrders(true)
  })
}

function clearFilters(): void {
  search.value = ''
  selectedCompany.value = null
  selectedStatus.value = null
  selectedDateRange.value = null
}

function openOrder(order: WarehouseOrder): void {
  void router.push({ name: 'warehouse-order-details', params: { id: order.id } })
}

function companyInitials(order: WarehouseOrder): string {
  return (order.company || order.orderNumber)
    .split(/[\s-]+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 3)
    .toUpperCase()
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

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
}
</script>

<template>
  <main class="warehouse-orders-archive-page">
    <section class="warehouse-orders-archive-page__toolbar">
      <div class="warehouse-orders-archive-page__title">
        <span><Archive :size="23" /></span>
        <div>
          <Tag value="Archiwum" severity="secondary" />
          <h1>Zamówienia magazynowe</h1>
          <p>Wspólna historia wysłanych i zarchiwizowanych zamówień.</p>
        </div>
      </div>
      <div class="warehouse-orders-archive-page__actions">
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Wyczyść filtry"
          aria-label="Wyczyść filtry"
          @click="clearFilters"
          ><Eraser :size="18" /></Button
        ><Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadOrders"
          ><RefreshCw :size="18"
        /></Button>
      </div>
    </section>
    <section class="warehouse-orders-archive-page__summary" aria-label="Podsumowanie archiwum">
      <article>
        <ClipboardList :size="19" /><span>Zarchiwizowane</span><strong>{{ orders.length }}</strong>
      </article>
      <article>
        <UsersRound :size="19" /><span>Firmy</span><strong>{{ companyOptions.length }}</strong>
      </article>
      <article>
        <CalendarClock :size="19" /><span>Ostatni wpis</span
        ><strong>{{ formatDate(latestArchiveDate) }}</strong>
      </article>
      <article>
        <Archive :size="19" /><span>Sztuki</span><strong>{{ archivedQuantity }}</strong>
      </article>
    </section>
    <section class="warehouse-orders-archive-page__filters">
      <label
        ><Search :size="17" /><InputText
          v-model="search"
          placeholder="Szukaj po numerze, firmie, statusie lub typie" /></label
      ><Select
        v-model="selectedCompany"
        :options="companyOptions"
        placeholder="Firma"
        :show-clear="Boolean(selectedCompany)"
      /><Select
        v-model="selectedStatus"
        :options="statusOptions"
        option-label="label"
        option-value="value"
        placeholder="Status"
        :show-clear="Boolean(selectedStatus)"
      /><DatePicker
        v-model="selectedDateRange"
        selection-mode="range"
        date-format="dd.mm.yy"
        show-icon
        icon-display="input"
        placeholder="Zakres archiwizacji"
      />
    </section>
    <section class="warehouse-orders-archive-page__table-wrap">
      <div v-if="isLoading" class="warehouse-orders-archive-page__state">
        <ProgressSpinner /><span>Ładuję archiwum...</span>
      </div>
      <div v-else-if="filteredOrders.length === 0" class="warehouse-orders-archive-page__state">
        <Archive :size="44" /><strong>Brak zamówień</strong
        ><span>Nie ma archiwalnych zamówień dla wybranych filtrów.</span>
      </div>
      <table v-else>
        <thead>
          <tr>
            <th>Zamówienie</th>
            <th>Status</th>
            <th>Archiwizacja</th>
            <th>Pozycje</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="order in filteredOrders"
            :key="order.id"
            tabindex="0"
            @click="openOrder(order)"
            @keydown.enter="openOrder(order)"
          >
            <td>
              <div class="warehouse-orders-archive-page__order-cell">
                <span class="warehouse-orders-archive-page__company-mark">{{ companyInitials(order) }}</span>
                <div>
                  <strong>{{ order.company || 'Zamówienie wewnętrzne' }}</strong>
                  <span><Building2 :size="13" /> {{ order.orderNumber }}</span>
                  <small>{{ warehouseOrderTypeLabel(order.orderType) }}</small>
                </div>
              </div>
            </td>
            <td>
              <Tag
                :value="order.status.label"
                class="warehouse-orders-archive-page__status"
                :style="{ backgroundColor: order.status.color || '#607086', color: '#fff' }"
              />
            </td>
            <td class="warehouse-orders-archive-page__date-cell"><small>Zarchiwizowano</small><strong>{{ formatDateTime(order.archivedAt) }}</strong></td>
            <td><div class="warehouse-orders-archive-page__quantity-cell"><ClipboardList :size="18" /><div><strong>{{ order.counts.totalQuantity }}</strong><span>{{ order.counts.itemCount }} pozycji</span></div></div></td>
            <td><span class="warehouse-orders-archive-page__open"><ArrowUpRight :size="18" /></span></td>
          </tr>
        </tbody>
      </table>
    </section>
  </main>
</template>

<style scoped>
.warehouse-orders-archive-page {
  display: grid;
  gap: 18px;
}
.warehouse-orders-archive-page__toolbar,
.warehouse-orders-archive-page__table-wrap {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}
.warehouse-orders-archive-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
}
.warehouse-orders-archive-page__title {
  display: flex;
  align-items: center;
  gap: 14px;
}
.warehouse-orders-archive-page__title > span {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--color-neutral-800);
  color: var(--color-white);
}
.warehouse-orders-archive-page__title h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}
.warehouse-orders-archive-page__title p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-weight: 650;
}
.warehouse-orders-archive-page__actions {
  display: flex;
  gap: 8px;
}
.warehouse-orders-archive-page__summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.warehouse-orders-archive-page__summary article {
  min-height: 92px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 10px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
}
.warehouse-orders-archive-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}
.warehouse-orders-archive-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.22rem;
  font-weight: 950;
}
.warehouse-orders-archive-page__filters {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(170px, 220px) minmax(170px, 220px) minmax(
      210px,
      260px
    );
  gap: 10px;
}
.warehouse-orders-archive-page__filters label {
  position: relative;
  display: flex;
  align-items: center;
}
.warehouse-orders-archive-page__filters label svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}
.warehouse-orders-archive-page__filters label :deep(input) {
  width: 100%;
  padding-left: 38px;
}
.warehouse-orders-archive-page__table-wrap {
  overflow: hidden;
  padding: 8px;
  background: linear-gradient(180deg, #f8faff, #fff);
}
table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0 6px;
}
th,
td {
  padding: 15px 14px;
  text-align: left;
  vertical-align: middle;
}
th {
  padding: 7px 14px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 950;
  text-transform: uppercase;
}
tbody tr {
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
tbody td {
  border-top: 1px solid #e8edf5;
  border-bottom: 1px solid #e8edf5;
  background: #fff;
}
tbody td:first-child {
  border-left: 1px solid #e8edf5;
  border-radius: 10px 0 0 10px;
}
tbody td:last-child {
  border-right: 1px solid #e8edf5;
  border-radius: 0 10px 10px 0;
}
tbody tr:hover,
tbody tr:focus {
  transform: translateY(-1px);
  outline: none;
  box-shadow: 0 8px 18px rgba(18, 31, 104, 0.08);
}
tbody tr:hover td,
tbody tr:focus td {
  border-color: rgba(18, 31, 104, 0.2);
  background: #fbfcff;
}
td strong,
td span {
  display: block;
}
td strong {
  color: var(--app-text);
}
td span,
td {
  color: var(--app-text-muted);
  font-weight: 700;
}
.warehouse-orders-archive-page__order-cell {
  display: flex;
  min-width: 280px;
  align-items: center;
  gap: 12px;
}
.warehouse-orders-archive-page__company-mark {
  width: 40px;
  height: 40px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--app-primary), #4054ba);
  color: #fff !important;
  font-size: 0.78rem;
  font-weight: 950;
}
.warehouse-orders-archive-page__order-cell > div {
  min-width: 0;
}
.warehouse-orders-archive-page__order-cell strong {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-orders-archive-page__order-cell span:not(.warehouse-orders-archive-page__company-mark) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 3px;
  font-size: 0.78rem;
}
.warehouse-orders-archive-page__order-cell small,
.warehouse-orders-archive-page__date-cell small {
  display: block;
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
}
.warehouse-orders-archive-page__order-cell small {
  color: var(--app-primary);
}
.warehouse-orders-archive-page__status,
.warehouse-orders-archive-page__status :deep(.p-tag-label) {
  color: #fff !important;
  font-weight: 850;
}
.warehouse-orders-archive-page__status {
  display: inline-flex;
  width: fit-content;
}
.warehouse-orders-archive-page__quantity-cell {
  display: flex;
  min-width: 130px;
  align-items: center;
  gap: 9px;
}
.warehouse-orders-archive-page__quantity-cell svg {
  color: var(--app-primary);
}
.warehouse-orders-archive-page__quantity-cell strong {
  color: var(--app-text);
}
.warehouse-orders-archive-page__quantity-cell span {
  margin-top: 2px;
  font-size: 0.76rem;
}
.warehouse-orders-archive-page__open {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: var(--color-primary-50);
  color: var(--app-primary) !important;
}
.warehouse-orders-archive-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}
.warehouse-orders-archive-page__state strong {
  color: var(--app-text);
}
@media (max-width: 1120px) {
  .warehouse-orders-archive-page__summary,
  .warehouse-orders-archive-page__filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .warehouse-orders-archive-page__table-wrap {
    overflow-x: auto;
  }
  table {
    min-width: 940px;
  }
}
@media (max-width: 720px) {
  .warehouse-orders-archive-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
  .warehouse-orders-archive-page__summary,
  .warehouse-orders-archive-page__filters {
    grid-template-columns: 1fr;
  }
}
</style>
