<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Archive,
  ArrowUpRight,
  Building2,
  CalendarClock,
  ClipboardList,
  FileWarning,
  RefreshCw,
  Search,
  UserRound,
  UsersRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { contractorsApiClient } from '@/api/contractors/ContractorsApiClient'
import { shortagesApiClient } from '@/api/shortages/ShortagesApiClient'
import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import AppImage from '@/components/common/AppImage.vue'
import { warehouseOrderTypeLabel } from '@/constants/warehouse/warehouseWorkflow.const'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'
import { formatDateTimeWithComma as formatDateTime } from '@/utils/date/formatDate'
import { getAcronym } from '@/utils/formatting/stringUtils'
import { getStatusColor } from '@/utils/styles/statusUtils'
import AppFilterBar from '@/components/layout/AppFilterBar.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import ArchiveSourcePicker, { type ArchiveSource } from './ArchiveSourcePicker.vue'

const router = useRouter()
const loader = useLoadSpinner()
const source = ref<ArchiveSource>('warehouse')
const warehouseOrders = ref<WarehouseOrder[]>([])
const companyPhotos = ref(new Map<string, string>())
const shortages = ref<Shortage[]>([])
const search = ref('')
const selectedArchiveDateRange = ref<Date[] | null>(null)
const first = ref(0)
const pageSize = ref(25)
const isLoading = computed(() => loader.isVisible.value)

const filteredWarehouseOrders = computed(() => {
  const phrase = search.value.trim().toLocaleLowerCase('pl-PL')
  const [dateFrom, dateTo] = selectedArchiveDateRange.value ?? []
  return warehouseOrders.value
    .filter(
      (order) =>
        matchesArchiveDate(order.archivedAt, dateFrom, dateTo) &&
        (!phrase ||
          [order.orderNumber, order.company]
            .filter(Boolean)
            .join(' ')
            .toLocaleLowerCase('pl-PL')
            .includes(phrase)),
    )
    .sort(
      (left, right) =>
        new Date(right.archivedAt ?? 0).getTime() - new Date(left.archivedAt ?? 0).getTime(),
    )
})
const filteredShortages = computed(() => {
  const phrase = search.value.trim().toLocaleLowerCase('pl-PL')
  const [dateFrom, dateTo] = selectedArchiveDateRange.value ?? []
  return shortages.value
    .filter(
      (shortage) =>
        matchesArchiveDate(shortage.archivedAt, dateFrom, dateTo) &&
        (!phrase ||
          [
            shortage.product?.skuCode ?? shortage.skuCode,
            shortage.product?.model ?? shortage.productName,
          ]
            .filter(Boolean)
            .join(' ')
            .toLocaleLowerCase('pl-PL')
            .includes(phrase)),
    )
    .sort(
      (left, right) =>
        new Date(right.archivedAt ?? 0).getTime() - new Date(left.archivedAt ?? 0).getTime(),
    )
})
const visibleWarehouseOrders = computed(() =>
  filteredWarehouseOrders.value.slice(first.value, first.value + pageSize.value),
)
const visibleShortages = computed(() =>
  filteredShortages.value.slice(first.value, first.value + pageSize.value),
)
const totalRecords = computed(() =>
  source.value === 'warehouse'
    ? filteredWarehouseOrders.value.length
    : filteredShortages.value.length,
)
const archivedQuantity = computed(() =>
  source.value === 'warehouse'
    ? warehouseOrders.value.reduce((total, order) => total + order.counts.totalQuantity, 0)
    : shortages.value.reduce((total, shortage) => total + shortage.quantity, 0),
)
const latestArchiveDate = computed(() => {
  const rows = source.value === 'warehouse' ? warehouseOrders.value : shortages.value
  return (
    [...rows].sort(
      (left, right) =>
        new Date(right.archivedAt ?? 0).getTime() - new Date(left.archivedAt ?? 0).getTime(),
    )[0]?.archivedAt ?? null
  )
})

onMounted(() => void loadArchive())
watch([source, search, selectedArchiveDateRange, pageSize], () => {
  first.value = 0
})
watch(source, () => void loadArchive())

async function loadArchive(): Promise<void> {
  await loader.run(async () => {
    if (source.value === 'warehouse') {
      const [orderRows, contractorRows] = await Promise.all([
        warehouseApiClient.getOrders(true),
        contractorsApiClient.getContractors().catch(() => []),
      ])

      warehouseOrders.value = orderRows
      companyPhotos.value = new Map(
        contractorRows.flatMap((contractor) =>
          contractor.photo ? [[contractor.name, contractor.photo] as const] : [],
        ),
      )
      return
    }
    shortages.value = await shortagesApiClient.getShortages({ isArchived: true })
  })
}

function openOrder(order: WarehouseOrder): void {
  void router.push({ name: 'warehouse-order-details', params: { id: order.id } })
}
function getCompanyPhoto(company: string | null): string | null {
  return company ? companyPhotos.value.get(company) ?? null : null
}
function getShortageName(shortage: Shortage): string {
  return shortage.product?.model ?? shortage.productName ?? 'Brak ręczny'
}
function getShortageSku(shortage: Shortage): string {
  return shortage.product?.skuCode ?? shortage.skuCode ?? 'Bez SKU'
}
function matchesArchiveDate(
  archivedAt: string | null,
  dateFrom: Date | undefined,
  dateTo: Date | undefined,
): boolean {
  if (!dateFrom && !dateTo) return true
  if (!archivedAt) return false

  const date = new Date(archivedAt)
  return (!dateFrom || date >= startOfDay(dateFrom)) && (!dateTo || date <= endOfDay(dateTo))
}
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
}
function changePage(event: { first: number; rows: number }): void {
  first.value = event.first
  pageSize.value = event.rows
}
</script>

<template>
  <main class="warehouse-orders-archive-page">
    <AppPageHeader
      eyebrow="Archiwum"
      title="Historia realizacji"
      :description="
        source === 'warehouse'
          ? 'Wspólna historia wysłanych i zarchiwizowanych zamówień.'
          : 'Zakończone braki produkcyjne — widok tylko do odczytu.'
      "
      :icon="Archive"
      ><template #actions
        ><Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadArchive"
          ><RefreshCw :size="18" /></Button></template
    ></AppPageHeader>
    <ArchiveSourcePicker :source="source" :disabled="isLoading" @select="source = $event" />
    <AppStatistics
      aria-label="Podsumowanie archiwum"
      :items="[
        {
          icon: source === 'warehouse' ? ClipboardList : FileWarning,
          label: source === 'warehouse' ? 'Zarchiwizowane' : 'Zarchiwizowane braki',
          value: totalRecords,
        },
        {
          icon: source === 'warehouse' ? UsersRound : UserRound,
          label: source === 'warehouse' ? 'Firmy' : 'Działy',
          value:
            source === 'warehouse'
              ? new Set(warehouseOrders.map((order) => order.company).filter(Boolean)).size
              : new Set(shortages.map((shortage) => shortage.department.id)).size,
        },
        { icon: CalendarClock, label: 'Ostatni wpis', value: formatDateTime(latestArchiveDate) },
        { icon: Archive, label: 'Sztuki', value: archivedQuantity },
      ]"
    />
    <AppFilterBar aria-label="Filtry archiwum"
      ><template #search
        ><Search :size="17" /><InputText
          v-model="search"
          :placeholder="
            source === 'warehouse'
              ? 'Szukaj po numerze lub firmie'
              : 'Szukaj po nazwie produktu lub SKU'
          "
      /></template>
      <DatePicker
        v-model="selectedArchiveDateRange"
        selection-mode="range"
        date-format="dd.mm.yy"
        placeholder="Zakres dat archiwizacji"
        show-icon
        icon-display="input"
        show-clear
      />
    </AppFilterBar>
    <section class="warehouse-orders-archive-page__table-wrap">
      <div v-if="isLoading" class="warehouse-orders-archive-page__state">
        <ProgressSpinner /><span>Ładuję archiwum...</span>
      </div>
      <div v-else-if="totalRecords === 0" class="warehouse-orders-archive-page__state">
        <Archive :size="44" /><strong>Brak wpisów</strong
        ><span>Nie ma archiwalnych wpisów dla podanego wyszukiwania.</span>
      </div>
      <template v-else>
        <table v-if="source === 'warehouse'">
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
              v-for="order in visibleWarehouseOrders"
              :key="order.id"
              tabindex="0"
              @click="openOrder(order)"
              @keydown.enter="openOrder(order)"
            >
              <td>
                <div class="warehouse-orders-archive-page__order-cell">
                  <AppImage
                    class="warehouse-orders-archive-page__company-mark"
                    :source="getCompanyPhoto(order.company)"
                    :alt="`Logo ${order.company || order.orderNumber}`"
                    :fallback-text="getAcronym(order.company || order.orderNumber, 3)"
                    fit="contain"
                  />
                  <div>
                    <strong>{{ order.company || 'Zamówienie wewnętrzne' }}</strong
                    ><span><Building2 :size="13" /> {{ order.orderNumber }}</span
                    ><small>{{ warehouseOrderTypeLabel(order.orderType) }}</small>
                  </div>
                </div>
              </td>
              <td>
                <Tag
                  :value="order.status.label"
                  class="warehouse-orders-archive-page__status"
                  :style="{ backgroundColor: getStatusColor(order.status), color: 'var(--color-white)' }"
                />
              </td>
              <td class="warehouse-orders-archive-page__date-cell">
                <small>Zarchiwizowano</small><strong>{{ formatDateTime(order.archivedAt) }}</strong>
              </td>
              <td>
                <div class="warehouse-orders-archive-page__quantity-cell">
                  <ClipboardList :size="18" />
                  <div>
                    <strong>{{ order.counts.totalQuantity }}</strong
                    ><span>{{ order.counts.itemCount }} pozycji</span>
                  </div>
                </div>
              </td>
              <td>
                <span class="warehouse-orders-archive-page__open"><ArrowUpRight :size="18" /></span>
              </td>
            </tr>
          </tbody>
        </table>
        <table v-else>
          <thead>
            <tr>
              <th>Produkt</th>
              <th>Dział</th>
              <th>Ilość</th>
              <th>Ukończył</th>
              <th>Ukończono</th>
              <th>Dodano</th>
              <th>Archiwizacja</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="shortage in visibleShortages"
              :key="shortage.id"
              class="warehouse-orders-archive-page__read-only-row"
            >
              <td>
                <div class="warehouse-orders-archive-page__shortage-product">
                  <strong>{{ getShortageName(shortage) }}</strong
                  ><span>{{ getShortageSku(shortage) }}</span>
                </div>
              </td>
              <td>{{ shortage.department.name }}</td>
              <td>
                <strong class="warehouse-orders-archive-page__shortage-quantity">{{
                  shortage.quantity
                }}</strong>
              </td>
              <td>{{ shortage.finishedByName || '-' }}</td>
              <td>{{ formatDateTime(shortage.finishedAt) }}</td>
              <td>{{ formatDateTime(shortage.timestamp) }}</td>
              <td>{{ formatDateTime(shortage.archivedAt) }}</td>
            </tr>
          </tbody>
        </table>
        <Paginator
          v-if="totalRecords > pageSize"
          :first="first"
          :rows="pageSize"
          :rows-per-page-options="[25, 50, 100]"
          :total-records="totalRecords"
          template="RowsPerPageDropdown FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink"
          @page="changePage"
        />
      </template>
    </section>
  </main>
</template>

<style scoped>
.warehouse-orders-archive-page {
  display: grid;
  gap: 18px;
}
.warehouse-orders-archive-page__table-wrap {
  overflow: hidden;
  padding: 8px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: linear-gradient(180deg, var(--app-surface-tinted), var(--app-surface));
  box-shadow: var(--app-shadow-md);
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
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease;
}
tbody td {
  border-top: 1px solid var(--app-border);
  border-bottom: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text-muted);
  font-weight: 700;
}
tbody td:first-child {
  border-left: 1px solid var(--app-border);
  border-radius: 10px 0 0 10px;
}
tbody td:last-child {
  border-right: 1px solid var(--app-border);
  border-radius: 0 10px 10px 0;
}
tbody tr:not(.warehouse-orders-archive-page__read-only-row) {
  cursor: pointer;
}
tbody tr:hover,
tbody tr:focus {
  transform: translateY(-1px);
  outline: none;
  box-shadow: 0 8px 18px color-mix(in srgb, var(--app-primary) 8%, transparent);
}
tbody tr:hover td,
tbody tr:focus td {
  border-color: color-mix(in srgb, var(--color-primary-900) 20%, transparent);
  background: var(--app-bg);
}
td strong,
td span {
  display: block;
}
td strong {
  color: var(--app-text);
}
.warehouse-orders-archive-page__order-cell {
  display: flex;
  min-width: 280px;
  align-items: center;
  gap: 12px;
}
.warehouse-orders-archive-page__company-mark {
  width: 34px;
  height: 34px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-surface);
  box-shadow: 0 2px 8px rgba(26, 43, 68, 0.08);
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 900;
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
  color: var(--color-white) !important;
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
.warehouse-orders-archive-page__quantity-cell svg,
.warehouse-orders-archive-page__shortage-quantity {
  color: var(--app-primary);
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
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary) !important;
}
.warehouse-orders-archive-page__shortage-product {
  min-width: 240px;
  display: grid;
  gap: 4px;
}
.warehouse-orders-archive-page__shortage-product span {
  font-size: 0.78rem;
}
.warehouse-orders-archive-page__shortage-quantity {
  font-size: 1.2rem;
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
.warehouse-orders-archive-page__table-wrap :deep(.p-paginator) {
  border: 0;
  background: transparent;
}
@media (max-width: 1120px) {
  .warehouse-orders-archive-page__table-wrap {
    overflow-x: auto;
  }
  table {
    min-width: 940px;
  }
}
</style>
