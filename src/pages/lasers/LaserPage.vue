<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Filter,
  PackageOpen,
  RefreshCcw,
  Search,
  Sparkles,
  Zap,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { ApiError } from '@/api/errors'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import type {
  Laser,
  LaserQueueItem,
  LaserQueueItemSource,
} from '@/types/lasers/types/lasers.response.types'
import type { LaserOrderGroup } from '@/types/lasers/types/lasers.view.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import LaserDxfUploadDialog from './components/LaserDxfUploadDialog.vue'
import LaserHistoryTable from './components/LaserHistoryTable.vue'
import LaserQueueTable from './components/LaserQueueTable.vue'

type SourceFilter = LaserQueueItemSource

const router = useRouter()
const toast = useAppToast()
const pageLoader = useLoadSpinner()
const listLoader = useLoadSpinner()

const lasers = ref<Laser[]>([])
const orders = ref<LaserQueueItem[]>([])
const history = ref<LaserQueueItem[]>([])
const selectedLaserId = ref<number | null>(null)
const sourceFilter = ref<SourceFilter>('order-item')
const departmentFilter = ref<string | null>('')
const orderFilter = ref<string | null>('')
const search = ref('')
const imagePreviewVisible = ref(false)
const imagePreviewUrl = ref<string | null>(null)
const imagePreviewTitle = ref('')
const dxfUploadVisible = ref(false)
const dxfUploadItem = ref<LaserQueueItem | null>(null)
const dxfUploadError = ref<string | null>(null)
const isUploadingDxf = ref(false)

const activeLasers = computed(() => lasers.value.filter((laser) => laser.active))
const selectedLaser = computed(
  () => activeLasers.value.find((laser) => laser.id === selectedLaserId.value) ?? null,
)
const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
const isListLoadingVisible = computed(() => listLoader.isVisible.value)
const queueCount = computed(() => orders.value.length)
const shortageCount = computed(
  () => orders.value.filter((item) => item.source === 'shortage').length,
)
const orderItemCount = computed(
  () => orders.value.filter((item) => item.source === 'order-item').length,
)
const ordersForSource = computed(() =>
  orders.value.filter((item) => item.source === sourceFilter.value),
)
const departmentOptions = computed(() => {
  const departments = new Map<string, string>()

  orders.value.forEach((item) => {
    departments.set(item.department.slug, item.department.name)
  })

  return [...departments.entries()]
    .sort((first, second) => first[1].localeCompare(second[1], 'pl'))
    .map(([value, label]) => ({ value, label }))
})
const orderOptions = computed(() => {
  const groups = new Map<string, string>()

  ordersForSource.value.forEach((item) => {
    groups.set(getGroupKey(item), getGroupLabel(item))
  })

  return [...groups.entries()]
    .sort((first, second) => first[1].localeCompare(second[1], 'pl'))
    .map(([value, label]) => ({ value, label }))
})
const filteredOrders = computed(() => {
  const normalizedSearch = normalizeSearch(search.value)

  return ordersForSource.value.filter((item) => {
    if (departmentFilter.value && item.department.slug !== departmentFilter.value) {
      return false
    }

    if (orderFilter.value && getGroupKey(item) !== orderFilter.value) {
      return false
    }

    if (!normalizedSearch) {
      return true
    }

    return normalizeSearch(
      [
        item.product.model,
        item.product.skuCode,
        item.product.manualDimensions,
        item.department.name,
        item.order.name,
        item.warehouseOrder?.orderNumber,
        item.warehouseOrder?.company,
      ]
        .filter(Boolean)
        .join(' '),
    ).includes(normalizedSearch)
  })
})
const groupedOrders = computed<LaserOrderGroup[]>(() => {
  const groups = new Map<string, LaserOrderGroup>()

  filteredOrders.value.forEach((item) => {
    const key =
      sourceFilter.value === 'shortage' ? `department:${item.department.slug}` : getGroupKey(item)
    const label = sourceFilter.value === 'shortage' ? item.department.name : getGroupLabel(item)

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        label,
        meta: item.warehouseOrder?.company ?? null,
        dateTo: item.warehouseOrder?.dateTo ?? item.order.dateTo,
        items: [],
      })
    }

    groups.get(key)?.items.push(item)
  })

  return [...groups.values()].sort((first, second) => first.label.localeCompare(second.label, 'pl'))
})
const historyToShow = computed(() => history.value.slice(0, 24))
const sourceOptions = computed<Array<{ value: SourceFilter; label: string; count: number }>>(() => [
  { value: 'order-item', label: 'Zamówienia hurtowe', count: orderItemCount.value },
  { value: 'shortage', label: 'Braki', count: shortageCount.value },
])

watch(selectedLaserId, (laserId) => {
  if (laserId) {
    void loadLaserData(laserId)
  }
})

watch(sourceFilter, () => {
  orderFilter.value = ''
})

onMounted(() => {
  void loadPageData()
})

async function loadPageData(): Promise<void> {
  await pageLoader.run(async () => {
    const laserRows = await lasersApiClient.getLasers()

    lasers.value = laserRows
    selectedLaserId.value = activeLasers.value[0]?.id ?? null
  })
}

async function loadLaserData(laserId: number): Promise<void> {
  await listLoader.run(async () => {
    const [orderRows, historyRows] = await Promise.all([
      lasersApiClient.getOrders(laserId),
      lasersApiClient.getHistory(laserId),
    ])

    orders.value = orderRows
    history.value = historyRows
    departmentFilter.value = ''
    orderFilter.value = ''
  })
}

async function refreshCurrentLaser(): Promise<void> {
  if (!selectedLaserId.value) {
    return
  }

  await loadLaserData(selectedLaserId.value)
}

async function copySku(item: LaserQueueItem): Promise<void> {
  const skuCode = item.product.skuCode

  if (!skuCode) {
    return
  }

  await navigator.clipboard.writeText(skuCode)
  toast.info('SKU skopiowane', skuCode)
}

function openImagePreview(item: LaserQueueItem): void {
  const imageUrl = resolveBackendAssetUrl(item.product.imagePath || item.product.thumbnailPath)

  if (!imageUrl) {
    return
  }

  imagePreviewUrl.value = imageUrl
  imagePreviewTitle.value = getProductName(item)
  imagePreviewVisible.value = true
}

function openDxfUpload(item: LaserQueueItem): void {
  dxfUploadItem.value = item
  dxfUploadError.value = null
  dxfUploadVisible.value = true
}

async function uploadDxf(file: File): Promise<void> {
  dxfUploadError.value = null
  const productId = dxfUploadItem.value?.product.id

  if (!productId) {
    dxfUploadError.value = 'Ta pozycja nie ma podpiętego produktu.'
    return
  }

  if (!file.name.toLocaleLowerCase('pl-PL').endsWith('.dxf')) {
    dxfUploadError.value = 'Można wgrać tylko plik z rozszerzeniem .dxf.'
    return
  }

  isUploadingDxf.value = true

  try {
    await productsApiClient.addDxfFile(productId, file)
    toast.success('DXF zapisany', `Plik został przypisany do SKU ${dxfUploadItem.value?.product.skuCode || '-'}.`)
    dxfUploadVisible.value = false
    await refreshCurrentLaser()
  } catch (error) {
    dxfUploadError.value = error instanceof ApiError ? error.message : 'Nie udało się wgrać DXF.'
  } finally {
    isUploadingDxf.value = false
  }
}

function openOrder(item: LaserQueueItem): void {
  const targetPath = item.order.id ? `/orders/${item.order.id}` : '/orders'

  void router.push(targetPath)
}

function setSourceFilter(value: SourceFilter): void {
  sourceFilter.value = value
}

function clearFilters(): void {
  sourceFilter.value = 'order-item'
  departmentFilter.value = ''
  orderFilter.value = ''
  search.value = ''
}

function getGroupKey(item: LaserQueueItem): string {
  return item.warehouseOrder
    ? `warehouse:${item.warehouseOrder.id}`
    : `${item.source}:${item.order.id ?? item.order.name ?? item.department.slug}`
}

function getGroupLabel(item: LaserQueueItem): string {
  return item.warehouseOrder?.orderNumber || item.order.name || item.department.name
}

function getProductName(item: LaserQueueItem): string {
  return item.product.model || 'Bez nazwy'
}

function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('pl-PL')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}
</script>

<template>
  <main class="laser-page">
    <section class="laser-page__hero">
      <div>
        <Tag class="laser-page__tag" value="Produkcja" />
        <h1>Laser</h1>
        <p>Kolejka cięcia z zamówień hurtowych i braków oraz historia ostatnich pozycji.</p>
      </div>

      <div class="laser-page__summary">
        <div>
          <Zap :size="20" />
          <span>Maszyna</span>
          <strong>{{ selectedLaser?.name ?? 'Brak' }}</strong>
        </div>
        <div>
          <PackageOpen :size="20" />
          <span>Pozycje</span>
          <strong>{{ queueCount }}</strong>
        </div>
        <div>
          <Sparkles :size="20" />
          <span>Historia 24h</span>
          <strong>{{ history.length }}</strong>
        </div>
      </div>
    </section>

    <section class="laser-page__tabs" aria-label="Lasery">
      <button
        v-for="laser in activeLasers"
        :key="laser.id"
        type="button"
        class="laser-page__tab"
        :class="{ 'is-active': laser.id === selectedLaserId }"
        @click="selectedLaserId = laser.id"
      >
        <Zap :size="17" />
        <span>{{ laser.name }}</span>
      </button>
    </section>

    <section class="laser-page__toolbar">
      <div class="laser-page__source-tabs">
        <button
          v-for="option in sourceOptions"
          :key="option.value"
          type="button"
          class="laser-page__source-tab"
          :class="{ 'is-active': sourceFilter === option.value }"
          @click="setSourceFilter(option.value)"
        >
          <span>{{ option.label }}</span>
          <strong>{{ option.count }}</strong>
        </button>
      </div>

      <Button
        type="button"
        label="Odśwież"
        severity="secondary"
        outlined
        :loading="isListLoadingVisible"
        @click="refreshCurrentLaser"
      >
        <template #icon>
          <RefreshCcw :size="16" />
        </template>
      </Button>
    </section>

    <section class="laser-page__filters">
      <label class="laser-page__search">
        <Search :size="18" />
        <InputText
          v-model="search"
          placeholder="Szukaj po nazwie, SKU, wymiarze lub zamówieniu"
          fluid
        />
      </label>

      <label>
        <span>Dział</span>
        <Select
          v-model="departmentFilter"
          :options="departmentOptions"
          option-label="label"
          option-value="value"
          :show-clear="Boolean(departmentFilter)"
          fluid
          placeholder="Wszystkie"
        />
      </label>

      <label>
        <span>Zamówienie</span>
        <Select
          v-model="orderFilter"
          :options="orderOptions"
          option-label="label"
          option-value="value"
          :show-clear="Boolean(orderFilter)"
          fluid
          placeholder="Wszystkie"
        />
      </label>

      <Button type="button" label="Wyczyść" severity="secondary" text @click="clearFilters">
        <template #icon>
          <Filter :size="16" />
        </template>
      </Button>
    </section>

    <div v-if="isPageLoadingVisible" class="laser-page__loading">
      <ProgressSpinner :stroke-width="4" aria-label="Ładowanie lasera" />
    </div>

    <Message v-else-if="!activeLasers.length" severity="info"> Brak aktywnych laserów. </Message>

    <section v-else class="laser-page__workspace">
      <LaserQueueTable
        :groups="groupedOrders"
        :visible-count="filteredOrders.length"
        :is-loading="isListLoadingVisible"
        @copy-sku="copySku"
        @preview-image="openImagePreview"
        @upload-dxf="openDxfUpload"
        @open-order="openOrder"
      />

      <LaserHistoryTable :items="historyToShow" :total-count="history.length" />
    </section>

    <Dialog
      v-model:visible="imagePreviewVisible"
      modal
      :draggable="false"
      :header="imagePreviewTitle"
      class="laser-page__image-dialog"
    >
      <img v-if="imagePreviewUrl" :src="imagePreviewUrl" :alt="imagePreviewTitle" />
    </Dialog>

    <LaserDxfUploadDialog
      v-model:visible="dxfUploadVisible"
      :item="dxfUploadItem"
      :is-uploading="isUploadingDxf"
      :error="dxfUploadError"
      @submit="uploadDxf"
    />
  </main>
</template>

<style scoped>
.laser-page {
  display: grid;
  gap: 18px;
}

.laser-page__hero {
  min-height: 280px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 430px);
  align-items: end;
  gap: 26px;
  padding: clamp(28px, 5vw, 52px);
  border: 1px solid rgba(18, 31, 104, 0.12);
  border-radius: 10px;
  background:
    linear-gradient(
      115deg,
      rgba(8, 47, 73, 0.96),
      rgba(18, 31, 104, 0.82) 48%,
      rgba(237, 28, 36, 0.72)
    ),
    radial-gradient(circle at 84% 12%, rgba(255, 255, 255, 0.24), transparent 22rem);
  color: var(--color-white);
  box-shadow: 0 26px 64px rgba(18, 31, 104, 0.2);
}

.laser-page__tag {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.13);
  color: var(--color-white);
}

.laser-page__hero h1 {
  margin: 18px 0 0;
  font-size: clamp(2.4rem, 5vw, 4.8rem);
  font-weight: 950;
  line-height: 0.96;
}

.laser-page__hero p {
  max-width: 620px;
  margin: 18px 0 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.7;
}

.laser-page__summary {
  display: grid;
  gap: 10px;
}

.laser-page__summary div {
  min-height: 72px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 12px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
}

.laser-page__summary span {
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.76rem;
  font-weight: 850;
  text-transform: uppercase;
}

.laser-page__summary strong {
  grid-column: 2;
  font-size: 1.08rem;
  font-weight: 950;
}

.laser-page__tabs,
.laser-page__toolbar,
.laser-page__filters {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.laser-page__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px;
}

.laser-page__tab,
.laser-page__source-tab {
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  font-weight: 850;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.laser-page__tab {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 13px;
}

.laser-page__tab:hover,
.laser-page__tab.is-active,
.laser-page__source-tab:hover,
.laser-page__source-tab.is-active {
  border-color: rgba(18, 31, 104, 0.2);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.laser-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px;
}

.laser-page__source-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.laser-page__source-tab {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 0 11px;
}

.laser-page__source-tab strong {
  min-width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(126, 131, 153, 0.12);
  font-size: 0.76rem;
}

.laser-page__filters {
  display: grid;
  grid-template-columns: minmax(260px, 1.4fr) minmax(180px, 0.7fr) minmax(220px, 0.9fr) auto;
  align-items: end;
  gap: 12px;
  padding: 14px;
}

.laser-page__filters label {
  min-width: 0;
  display: grid;
  gap: 6px;
}

.laser-page__filters label > span {
  color: var(--app-text-soft);
  font-size: 0.78rem;
  font-weight: 850;
}

.laser-page__search {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  color: var(--app-text-muted);
}

.laser-page__workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
  gap: 14px;
  align-items: start;
}

.laser-page__loading {
  min-height: 240px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.laser-page__image-dialog img {
  width: min(820px, 82vw);
  max-height: 78vh;
  object-fit: contain;
  border-radius: 8px;
}

@media (max-width: 1280px) {
  .laser-page__workspace,
  .laser-page__filters {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .laser-page__hero,
  .laser-page__toolbar {
    grid-template-columns: 1fr;
  }

  .laser-page__hero {
    min-height: auto;
  }

  .laser-page__toolbar {
    display: grid;
  }
}
</style>
