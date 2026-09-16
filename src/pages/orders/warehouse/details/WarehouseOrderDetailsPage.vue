<script setup lang="ts">
import {
  Boxes,
  Layers,
  ListChecks,
  MoreHorizontal,
  Package,
  PackageSearch,
  Plus,
  Search,
  Timer,
  Trash2,
  TriangleAlert,
  Weight,
} from '@lucide/vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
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
import { warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import { useAppConfirm } from '@/composables/useAppConfirm'

const actionsVisible = ref(false)
const filesVisible = ref(false)
const itemActionsVisible = ref(false)
const partialCollectionVisible = ref(false)
const selectedItem = ref<import('@/types/warehouse/types/warehouse.response.types').WarehouseOrderItem | null>(null)
const partialQuantity = ref<number | null>(null)
const errorPalletId = ref<number | null>(null)
const warehousePallets = ref<import('@/types/warehouse/types/warehouse.response.types').WarehousePallet[]>([])
const transportDialogVisible = ref(false)
const startCollectionVisible = ref(false)
const startNoPallets = ref(false)
const startInvertedPacking = ref(false)
const noPalletTransportRows = ref<Array<{ name: string; manualWeightKg: number | null }>>([])
const palletTransportWeights = ref<Array<{ palletId: number; palletName: string; manualWeightKg: number | null }>>([])
const router = useRouter()
const toast = useAppToast()
const activeTab = ref<'items' | 'departments'>('items')
const {
  isPageLoadingVisible,
  itemStatuses,
  loadError,
  loadPageData,
  order,
  setOrder,
} = useWarehouseOrderDetailsData()
const {
  canEditItemStatuses,
  departments,
  filteredItems,
  filters,
  isReadOnly,
  collectItem: collectItemRequest,
  uncollectItem,
} =
  useWarehouseOrderDetailsItems(order, itemStatuses, setOrder)
const confirm = useAppConfirm()
const actions = useWarehouseOrderDetailsActions(() => order.value, setOrder, loadPageData)
const progress = computed(() => {
  const counts = order.value?.counts
  const total = counts?.totalQuantity ?? 0
  const ready = counts?.readyQuantity ?? counts?.collectedQuantity ?? 0
  return { ready, total }
})
const logistics = computed(() =>
  order.value?.isSmallOrder ? order.value.packageProgress : order.value?.palletProgress,
)
const canSendErrorToDepartment = computed(() =>
  order.value?.status.code === warehouseOrderStatusCodes.inProductionShortages,
)
const canAddErrorToPallet = computed(() =>
  [warehouseOrderStatusCodes.collecting, warehouseOrderStatusCodes.inProductionShortages]
    .includes(order.value?.status.code as never),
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

const orderAction = computed(() => {
  switch (order.value?.status.code) {
    case warehouseOrderStatusCodes.new: return { label: 'Przekaż do zbierania', run: () => warehouseApiClient.sendToCollection(order.value!.id) }
    case warehouseOrderStatusCodes.readyForCollection: return { label: 'Rozpocznij zbieranie', run: () => warehouseApiClient.startCollection(order.value!.id, { createSession: false }) }
    case warehouseOrderStatusCodes.collecting: return { label: 'Zakończ zbieranie', run: () => warehouseApiClient.finishCollection(order.value!.id, true) }
    case warehouseOrderStatusCodes.inProductionShortages: return { label: 'Przygotuj transport', run: async () => order.value! }
    case warehouseOrderStatusCodes.waitingForTransport: return { label: 'Wyślij zamówienie', run: () => warehouseApiClient.ship(order.value!.id) }
    default: return null
  }
})
const partialRemainingQuantity = computed(() => {
  if (!selectedItem.value || !partialQuantity.value) return null
  return selectedItem.value.quantity - partialQuantity.value
})

async function openTransportDialog(): Promise<void> {
  if (!order.value) return

  if (order.value.noPallets) {
    noPalletTransportRows.value = [{ name: 'M01', manualWeightKg: null }]
  } else if (!order.value.isSmallOrder) {
    const pallets = await warehouseApiClient.getPallets(order.value.id)
    palletTransportWeights.value = pallets.map((pallet) => ({
      palletId: pallet.id,
      palletName: pallet.name,
      manualWeightKg: pallet.manualWeightKg,
    }))
  }

  transportDialogVisible.value = true
}

function addNoPalletTransportRow(): void {
  noPalletTransportRows.value.push({
    name: `M${String(noPalletTransportRows.value.length + 1).padStart(2, '0')}`,
    manualWeightKg: null,
  })
}

function removeNoPalletTransportRow(index: number): void {
  if (noPalletTransportRows.value.length > 1) noPalletTransportRows.value.splice(index, 1)
}

function submitTransportWeights(): void {
  if (!order.value) return
  const palletsForTransport = order.value.noPallets
    ? noPalletTransportRows.value
    : palletTransportWeights.value
  if (!order.value.isSmallOrder && (
    !palletsForTransport.length ||
    palletsForTransport.some((pallet) => !Number.isFinite(pallet.manualWeightKg))
  )) {
    toast.warning('Uzupełnij ręczne wagi wszystkich palet przed przygotowaniem transportu.')
    return
  }

  confirm.require({
    header: 'Przygotować transport?',
    message: order.value.isSmallOrder
      ? 'System sprawdzi gotowość paczek i wygenerowane etykiety.'
      : 'System zapisze ręczne wagi palet i przełączy zamówienie do transportu.',
    acceptLabel: 'Przygotuj transport',
    accept: async () => {
      const transportPallets = order.value!.isSmallOrder
        ? []
        : palletsForTransport.map((pallet) => {
          if ('name' in pallet) {
            return { palletName: pallet.name, manualWeightKg: pallet.manualWeightKg! }
          }

          return {
            palletId: pallet.palletId,
            palletName: pallet.palletName,
            manualWeightKg: pallet.manualWeightKg!,
          }
        })
      setOrder(await warehouseApiClient.markReadyForTransport(order.value!.id, transportPallets))
      transportDialogVisible.value = false
      toast.success('Zamówienie oczekuje na transport')
    },
  })
}

function openStartCollectionDialog(): void {
  if (!order.value) return
  startNoPallets.value = order.value.noPallets
  startInvertedPacking.value = order.value.invertedPacking
  startCollectionVisible.value = true
}

function disableInvertedPackingWhenPalletsEnabled(): void {
  if (!startNoPallets.value) startInvertedPacking.value = false
}

async function startCollection(): Promise<void> {
  if (!order.value) return

  const updatedOrder = await warehouseApiClient.startCollection(order.value.id, {
    createSession: false,
    noPallets: order.value.isSmallOrder ? false : startNoPallets.value,
    invertedPacking: order.value.isSmallOrder ? false : startInvertedPacking.value,
  })
  setOrder(updatedOrder)
  startCollectionVisible.value = false
  toast.success('Zbieranie zostało rozpoczęte')
}

async function collectItem(
  item: import('@/types/warehouse/types/warehouse.response.types').WarehouseOrderItem,
  quantity?: number,
): Promise<void> {
  if (!order.value) return

  if (!order.value.isSmallOrder && !order.value.noPallets) {
    const pallets = await warehouseApiClient.getPallets(order.value.id)
    const defaultPallet = pallets.find((pallet) => pallet.name === 'M01')
    if (!defaultPallet) {
      toast.warning('Utwórz paletę M01 przed zbieraniem pozycji w trybie paletowym.')
      await router.push({ name: 'warehouse-order-containers', params: { id: order.value.id } })
      return
    }

    await collectItemRequest(item, quantity, defaultPallet.id)
    return
  }

  await collectItemRequest(item, quantity)
}

async function runOrderAction(): Promise<void> {
  if (!orderAction.value || !order.value) return
  if (order.value.status.code === warehouseOrderStatusCodes.readyForCollection) {
    openStartCollectionDialog()
    return
  }
  if (order.value.status.code === warehouseOrderStatusCodes.inProductionShortages) {
    await openTransportDialog()
    return
  }
  if (order.value.status.code === warehouseOrderStatusCodes.waitingForTransport) {
    confirm.require({ header: 'Wysłać zamówienie?', message: 'Zamówienie zostanie zarchiwizowane wraz z aktywnymi elementami powiązanymi.', acceptLabel: 'Wyślij', accept: async () => { setOrder(await orderAction.value!.run()); toast.success('Zamówienie zostało wysłane') } })
    return
  }
  const messages: Record<string, { header: string; message: string; toast: string }> = {
    [warehouseOrderStatusCodes.new]: {
      header: 'Przekazać do zbierania?',
      message: 'Zamówienie będzie dostępne do rozpoczęcia zbierania.',
      toast: 'Zamówienie przekazane do zbierania',
    },
    [warehouseOrderStatusCodes.collecting]: {
      header: 'Zakończyć zbieranie?',
      message: 'Otwarte sesje zostaną zakończone, a niezebrane pozycje zostaną przekazane do produkcji.',
      toast: 'Zbieranie zostało zakończone',
    },
  }
  const confirmation = messages[order.value.status.code]
  if (!confirmation) return
  confirm.require({
    header: confirmation.header,
    message: confirmation.message,
    acceptLabel: 'Potwierdź',
    rejectLabel: 'Anuluj',
    accept: async () => {
      const wasCollecting = order.value?.status.code === warehouseOrderStatusCodes.collecting
      const wasEverythingCollected = order.value?.counts.notCollectedQuantity === 0
      const updatedOrder = await orderAction.value!.run()
      setOrder(updatedOrder)
      toast.success(confirmation.toast)
      if (
        wasCollecting &&
        wasEverythingCollected &&
        updatedOrder.status.code === warehouseOrderStatusCodes.inProductionShortages &&
        updatedOrder.counts.departmentOrdersCount === 0
      ) {
        await openTransportDialog()
      }
    },
  })
}

function deleteOrder(): void {
  if (!order.value) return
  confirm.require({
    header: 'Trwale usunąć zamówienie?',
    message: 'Usunięte zostaną także utworzone zamówienia działowe i braki. Tej operacji nie można cofnąć.',
    acceptLabel: 'Usuń trwale',
    rejectLabel: 'Anuluj',
    accept: async () => {
      const deletedOrderId = order.value!.id
      await warehouseApiClient.deleteOrder(deletedOrderId)
      toast.success('Zamówienie zostało usunięte')
      await router.push({ name: 'warehouse-orders' })
    },
  })
}

function collectPartially(item: import('@/types/warehouse/types/warehouse.response.types').WarehouseOrderItem): void {
  selectedItem.value = item
  partialQuantity.value = 1
  partialCollectionVisible.value = true
}

async function submitPartialCollection(): Promise<void> {
  if (!selectedItem.value || !partialQuantity.value || partialQuantity.value >= selectedItem.value.quantity) return
  await collectItem(selectedItem.value, partialQuantity.value)
  await loadPageData()
  partialCollectionVisible.value = false
}

function openItemActions(item: import('@/types/warehouse/types/warehouse.response.types').WarehouseOrderItem): void {
  selectedItem.value = item
  errorPalletId.value = null
  if (item.status.code === 'ERROR' && order.value && !order.value.isSmallOrder) {
    void warehouseApiClient.getPallets(order.value.id).then((pallets) => (warehousePallets.value = pallets))
  }
  itemActionsVisible.value = true
}

async function deleteErrorItem(): Promise<void> {
  if (!order.value || !selectedItem.value) return
  confirm.require({
    header: 'Usunąć pozycję z zamówienia?',
    message: 'Pozycja zostanie trwale usunięta z tego zamówienia magazynowego.',
    acceptLabel: 'Usuń',
    accept: async () => {
      await warehouseApiClient.deleteErrorItem(order.value!.id, selectedItem.value!.id)
      setOrder({ ...order.value!, items: order.value!.items?.filter((item) => item.id !== selectedItem.value!.id) })
      toast.success('Pozycja została usunięta')
      itemActionsVisible.value = false
    },
  })
}

function sendErrorItemToDepartment(): void {
  if (!order.value || !selectedItem.value) return
  const existingDepartmentOrder = order.value.departmentProgress.some(
    (departmentOrder) =>
      departmentOrder.department.id === selectedItem.value!.product.department.id &&
      departmentOrder.status?.code !== 'SENT_TO_WAREHOUSE',
  )
  confirm.require({
    header: existingDepartmentOrder ? 'Wysłać pozycję do działu?' : 'Utworzyć zamówienie działowe?',
    message: existingDepartmentOrder
      ? 'Pozycja wróci do aktywnego zamówienia wybranego działu.'
      : `Dla działu ${selectedItem.value.product.department.name} nie ma aktywnego zamówienia. System utworzy je i przekaże do niego pozycję.`,
    acceptLabel: existingDepartmentOrder ? 'Wyślij do działu' : 'Utwórz i wyślij',
    accept: async () => {
      await warehouseApiClient.sendErrorItemToDepartment(
        order.value!.id,
        selectedItem.value!.id,
        !existingDepartmentOrder,
      )
      await loadPageData()
      toast.success(existingDepartmentOrder ? 'Pozycja została wysłana do działu' : 'Utworzono zamówienie działowe i wysłano pozycję')
      itemActionsVisible.value = false
    },
  })
}

function addErrorItemToPallet(): void {
  if (!order.value || !selectedItem.value || !errorPalletId.value) return
  const pallet = warehousePallets.value.find((candidate) => candidate.id === errorPalletId.value)
  confirm.require({
    header: 'Dodać pozycję do palety?',
    message: `Pozycja zostanie oznaczona jako zebrana i przypisana do palety ${pallet?.name ?? '-'}.`,
    acceptLabel: 'Dodaj do palety',
    accept: async () => {
      await warehouseApiClient.addErrorItemToPallet(order.value!.id, selectedItem.value!.id, errorPalletId.value!)
      await loadPageData()
      toast.success('Pozycja została dodana do palety')
      itemActionsVisible.value = false
    },
  })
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

function goToPacking(): void {
  if (!order.value) return
  void router.push({ name: 'warehouse-order-containers', params: { id: order.value.id } })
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
        <header
          class="warehouse-order-details-page__panel-header warehouse-order-details-page__panel-header--meta"
        >
          <div class="warehouse-order-details-page__meta-badges">
            <span class="warehouse-order-details-page__meta-badge"
              >Utworzone <strong>{{ formatDateTime(order.createdAt) }}</strong></span
            >
            <span v-if="order.packingStartedAt" class="warehouse-order-details-page__meta-badge"
              >Pakowanie rozpoczęte <strong>{{ formatDateTime(order.packingStartedAt) }}</strong></span
            >
            <span v-if="order.distributedAt" class="warehouse-order-details-page__meta-badge"
              >Rozdzielone <strong>{{ formatDateTime(order.distributedAt) }}</strong></span
            >
            <span v-if="order.readyAt" class="warehouse-order-details-page__meta-badge"
              >Gotowe <strong>{{ formatDateTime(order.readyAt) }}</strong></span
            >
            <span v-if="order.archivedAt" class="warehouse-order-details-page__meta-badge"
              >Wysłane <strong>{{ formatDateTime(order.archivedAt) }}</strong></span
            >
            <span v-if="order.noPallets" class="warehouse-order-details-page__meta-badge is-mode"
              >Bez palet</span
            >
            <span v-if="order.invertedPacking" class="warehouse-order-details-page__meta-badge is-mode"
              >Inwersja pakowania</span
            >
          </div>
          <div class="warehouse-order-details-page__detail-actions">
            <Button label="Pakowanie" severity="secondary" outlined @click="goToPacking"
              ><Boxes :size="18"
            /></Button>
            <Button label="Akcje" @click="actionsVisible = true"
              ><MoreHorizontal :size="18"
            /></Button>
          </div>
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
            <Button v-if="orderAction" :label="orderAction.label" :disabled="isReadOnly" @click="runOrderAction" />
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
              <div>
                <strong>{{ progress.ready }} / {{ progress.total }}</strong
                ><small>Produkty gotowe</small>
              </div>
            </article>
            <article>
              <span><ListChecks :size="21" /></span>
              <div>
                <strong>{{ order.counts.notCollectedQuantity }}</strong
                ><small>Do działów</small>
              </div>
            </article>
            <article>
              <span><Boxes :size="21" /></span>
              <div>
                <strong>{{ logistics?.ready ?? 0 }} / {{ logistics?.total ?? 0 }}</strong
                ><small>{{ order.isSmallOrder ? 'Paczki gotowe' : 'Palety gotowe' }}</small>
              </div>
            </article>
            <article>
              <span><Layers :size="21" /></span>
              <div>
                <strong>{{ order.counts.itemCount }}</strong
                ><small>Pozycje</small>
              </div>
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
          >
            <Package :size="17" /> Pozycje
          </button>
          <button
            v-if="!order.isSmallOrder"
            type="button"
            class="warehouse-order-details-page__tab"
            :class="{ 'is-active': activeTab === 'departments' }"
            :aria-selected="activeTab === 'departments'"
            @click="activeTab = 'departments'"
          >
            <ListChecks :size="17" /> Postęp działów
          </button>
        </nav>
        <template v-if="activeTab === 'items'">
          <div class="warehouse-order-details-page__filters">
            <label
              ><Search :size="18" /><InputText
                v-model="filters.search"
                placeholder="Szukaj SKU, modelu lub działu"
            /></label>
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
              :is-small-order="order.isSmallOrder"
              :is-read-only="isReadOnly"
              :can-edit-statuses="canEditItemStatuses"
              @collect="collectItem"
              @uncollect="uncollectItem"
              @collect-partially="collectPartially"
              @actions="openItemActions"
            />
          </div>
          <div v-else class="warehouse-order-details-page__empty-state">
            <PackageSearch :size="30" />
            <strong>Brak wyników dla wybranych filtrów</strong>
            <span>Zmień wyszukiwaną frazę albo wyczyść filtry działu i statusu.</span>
          </div>
        </template>
        <div
          v-else-if="order.departmentProgress.length"
          class="warehouse-order-details-page__table-wrap"
        >
          <table class="warehouse-order-details-page__department-table">
            <thead>
              <tr>
                <th>Dział</th>
                <th>Zamówienie</th>
                <th>Gotowe</th>
                <th>Status</th>
                <th>Pozycje</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="department in order.departmentProgress" :key="department.orderId">
                <td>{{ department.department.name }}</td>
                <td>{{ department.orderName || '-' }}</td>
                <td>
                  <strong
                    >{{ department.completedQuantity }} / {{ department.totalQuantity }}</strong
                  ><ProgressBar
                    :value="
                      department.totalQuantity
                        ? Math.round(
                            (department.completedQuantity / department.totalQuantity) * 100,
                          )
                        : 0
                    "
                    :show-value="false"
                  />
                </td>
                <td>
                  <Tag
                    :value="
                      department.isReadyForWarehouse
                        ? 'Gotowe dla magazynu'
                        : department.status?.label || 'Brak statusu'
                    "
                    :severity="department.isReadyForWarehouse ? 'success' : 'secondary'"
                  />
                </td>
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
      @refresh="actions.refresh"
      @export="actions.exportProducts"
      @manage-files="filesVisible = true"
      @copy-public-link="copyPublicLink"
      @delete="deleteOrder"
    />
    <WarehouseOrderFilesDialog v-if="order" v-model:visible="filesVisible" :order-id="order.id" />
    <Dialog v-model:visible="startCollectionVisible" modal header="Rozpocznij zbieranie" :draggable="false">
      <div class="warehouse-order-details-page__start-collection-dialog">
        <p>Zamówienie przejdzie do aktywnego zbierania. Z panelu administratora nie tworzymy sesji pakowania.</p>
        <template v-if="!order?.isSmallOrder">
          <label class="warehouse-order-details-page__packing-option" for="no-pallets">
            <Checkbox
              v-model="startNoPallets"
              input-id="no-pallets"
              binary
              @update:model-value="disableInvertedPackingWhenPalletsEnabled"
            />
            <span>
              <strong>Tryb bez palet</strong>
              <small>System utworzy techniczną paletę M01 i przypisze do niej zbierane pozycje.</small>
            </span>
          </label>
          <label class="warehouse-order-details-page__packing-option" :class="{ 'is-disabled': !startNoPallets }" for="inverted-packing">
            <Checkbox v-model="startInvertedPacking" input-id="inverted-packing" binary :disabled="!startNoPallets" />
            <span>
              <strong>Inwersja pakowania</strong>
              <small>Wszystkie pozycje od razu będą oznaczone jako zebrane i przypisane do M01.</small>
            </span>
          </label>
        </template>
        <Message v-else severity="info">Małe zamówienie używa paczek, dlatego tryby paletowe nie są dostępne.</Message>
      </div>
      <template #footer>
        <Button label="Anuluj" severity="secondary" text @click="startCollectionVisible = false" />
        <Button label="Rozpocznij zbieranie" @click="startCollection" />
      </template>
    </Dialog>
    <Dialog
      v-model:visible="transportDialogVisible"
      modal
      header="Przygotowanie transportu"
      :draggable="false"
      :style="{ width: 'min(680px, calc(100vw - 2rem))' }"
    >
      <div class="warehouse-order-details-page__transport-dialog">
        <header class="warehouse-order-details-page__transport-intro">
          <span class="warehouse-order-details-page__transport-icon"><Weight :size="22" /></span>
          <div>
            <strong>{{ order?.isSmallOrder ? 'Weryfikacja paczek' : 'Deklaracja wag palet' }}</strong>
            <p>
              {{ order?.isSmallOrder
                ? 'Przed przekazaniem do transportu sprawdzimy paczki i etykiety.'
                : order?.noPallets
                  ? 'Podaj wagi palet, które zostaną utworzone na potrzeby transportu.'
                  : 'Podaj ręczną wagę każdej palety przypisanej do tego zamówienia.' }}
            </p>
          </div>
        </header>
        <Message v-if="order?.isSmallOrder" severity="info">Po potwierdzeniu system sprawdzi gotowość paczek oraz wygenerowane etykiety.</Message>
        <template v-else-if="order?.noPallets">
          <div class="warehouse-order-details-page__transport-list">
            <article v-for="(pallet, index) in noPalletTransportRows" :key="pallet.name" class="warehouse-order-details-page__transport-row">
              <div class="warehouse-order-details-page__transport-pallet">
                <span>{{ index + 1 }}</span>
                <div><strong>{{ pallet.name }}</strong><small>Paleta zostanie utworzona</small></div>
              </div>
              <label>
                <span>Waga ręczna</span>
                <InputNumber v-model="pallet.manualWeightKg" :min="0" :max-fraction-digits="2" suffix=" kg" placeholder="np. 125,50" />
              </label>
              <Button
                severity="danger"
                text
                rounded
                title="Usuń paletę"
                aria-label="Usuń paletę"
                :disabled="noPalletTransportRows.length === 1"
                @click="removeNoPalletTransportRow(index)"
              ><Trash2 :size="18" /></Button>
            </article>
          </div>
          <Button class="warehouse-order-details-page__transport-add" label="Dodaj paletę" severity="secondary" outlined @click="addNoPalletTransportRow"><Plus :size="17" /></Button>
        </template>
        <template v-else>
          <div v-if="palletTransportWeights.length" class="warehouse-order-details-page__transport-list">
            <article v-for="(pallet, index) in palletTransportWeights" :key="pallet.palletId" class="warehouse-order-details-page__transport-row">
              <div class="warehouse-order-details-page__transport-pallet">
                <span>{{ index + 1 }}</span>
                <div><strong>{{ pallet.palletName }}</strong><small>Istniejąca paleta</small></div>
              </div>
              <label>
                <span>Waga ręczna</span>
                <InputNumber v-model="pallet.manualWeightKg" :min="0" :max-fraction-digits="2" suffix=" kg" placeholder="np. 125,50" />
              </label>
            </article>
          </div>
          <Message v-else severity="warn">Dodaj paletę do zamówienia przed przygotowaniem transportu.</Message>
        </template>
      </div>
      <template #footer>
        <Button label="Anuluj" severity="secondary" text @click="transportDialogVisible = false" />
        <Button label="Przygotuj transport" @click="submitTransportWeights" />
      </template>
    </Dialog>
    <Dialog v-model:visible="partialCollectionVisible" modal header="Zbierz częściowo" :draggable="false">
      <p>Pozycja: <strong>{{ selectedItem?.product.skuCode }}</strong>. Pozostała część nadal będzie niezebrana.</p>
      <div class="warehouse-order-details-page__partial-dialog">
        <div class="warehouse-order-details-page__partial-summary">
          <span>Do zebrania</span><strong>{{ selectedItem?.quantity ?? 0 }} szt.</strong>
        </div>
        <label><span>Ilość zebrana</span><InputNumber v-model="partialQuantity" :min="1" :max="(selectedItem?.quantity ?? 1) - 1" show-buttons /></label>
        <Message v-if="partialRemainingQuantity !== null" severity="info">Niezebrane pozostanie: <strong>{{ partialRemainingQuantity }} szt.</strong></Message>
      </div>
      <template #footer><Button label="Anuluj" severity="secondary" text @click="partialCollectionVisible = false" /><Button label="Zapisz podział" :disabled="!partialQuantity" @click="submitPartialCollection" /></template>
    </Dialog>
    <Dialog v-model:visible="itemActionsVisible" modal header="Akcje pozycji" :draggable="false">
      <p><strong>{{ selectedItem?.product.skuCode }}</strong> — {{ selectedItem?.product.model }}</p>
      <template v-if="selectedItem?.status.code === 'ERROR'">
        <Message severity="error">{{ selectedItem.errorReason || 'Pozycja wymaga decyzji magazynu.' }}</Message>
        <div class="warehouse-order-details-page__item-action-list">
          <Button label="Usuń z zamówienia" severity="danger" outlined @click="deleteErrorItem" />
          <Button v-if="canSendErrorToDepartment" label="Wyślij do działu" severity="secondary" outlined @click="sendErrorItemToDepartment" />
          <template v-if="!order?.isSmallOrder && canAddErrorToPallet">
            <Select v-model="errorPalletId" :options="warehousePallets" option-label="name" option-value="id" placeholder="Wybierz paletę" />
            <Button label="Dodaj do palety magazynowej" severity="secondary" outlined :disabled="!errorPalletId" @click="addErrorItemToPallet" />
          </template>
        </div>
      </template>
      <p v-else>Ta pozycja nie ma dodatkowych akcji. Zbieranie wykonaj przyciskami w tabeli.</p>
      <template #footer><Button label="Zamknij" severity="secondary" text @click="itemActionsVisible = false" /></template>
    </Dialog>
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
.warehouse-order-details-page__start-collection-dialog {
  display: grid;
  gap: 0.8rem;
  min-width: min(100%, 430px);
}
.warehouse-order-details-page__start-collection-dialog > p {
  margin: 0;
  color: var(--warehouse-detail-muted);
  font-weight: 600;
  line-height: 1.5;
}
.warehouse-order-details-page__packing-option {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 0.7rem;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  padding: 0.8rem;
  cursor: pointer;
}
.warehouse-order-details-page__packing-option.is-disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.warehouse-order-details-page__packing-option strong,
.warehouse-order-details-page__packing-option small {
  display: block;
}
.warehouse-order-details-page__packing-option small {
  margin-top: 0.18rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.4;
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
.warehouse-order-details-page__panel-header--meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.warehouse-order-details-page__panel-header h1,
.warehouse-order-details-page__panel-header h2,
.warehouse-order-details-page__panel-header p,
.warehouse-order-details-page__panel-header small {
  margin: 0;
}
.warehouse-order-details-page__panel-header h1 {
  font-size: 1.08rem;
  line-height: 1.2;
}
.warehouse-order-details-page__panel-header h2 {
  margin-top: 1rem;
  font-size: 1rem;
}
.warehouse-order-details-page__panel-header p,
.warehouse-order-details-page__panel-header small {
  display: block;
  margin-top: 0.35rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.86rem;
  font-weight: 700;
}
.warehouse-order-details-page__panel-body {
  padding: 1rem;
}
.warehouse-order-details-page__meta-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.warehouse-order-details-page__meta-badge {
  display: inline-flex;
  gap: 0.35rem;
  min-height: 30px;
  align-items: center;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  padding: 0.35rem 0.55rem;
  background: #f7f9fc;
  color: var(--warehouse-detail-muted);
  font-size: 0.78rem;
  font-weight: 700;
}
.warehouse-order-details-page__meta-badge strong {
  color: var(--warehouse-detail-text);
}
.warehouse-order-details-page__meta-badge.is-mode {
  border-color: #fed7aa;
  background: #fff7ed;
  color: #9a3412;
}
.warehouse-order-details-page__no-pallets {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 0.85rem;
  align-items: start;
  margin-bottom: 1rem;
  border: 1px solid #fecaca;
  border-left: 5px solid #ef4444;
  border-radius: 8px;
  padding: 0.95rem;
  background: #fff7f7;
  color: #7f1d1d;
}
.warehouse-order-details-page__no-pallets > span {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #fee2e2;
  color: #b91c1c;
}
.warehouse-order-details-page__no-pallets strong,
.warehouse-order-details-page__no-pallets p {
  margin: 0;
}
.warehouse-order-details-page__no-pallets p {
  margin-top: 0.2rem;
  color: #991b1b;
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.45;
}
.warehouse-order-details-page__status-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.8rem;
  align-items: center;
  margin-bottom: 1rem;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  padding: 0.8rem;
  background: linear-gradient(180deg, #fff, #f7f9fc);
}
.warehouse-order-details-page__status-toolbar p {
  margin: 0;
  color: var(--warehouse-detail-muted);
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
}
.warehouse-order-details-page__status-pill {
  min-height: 40px;
  margin-top: 0.35rem;
  padding: 0.65rem 0.95rem;
  color: #fff !important;
  font-size: 0.92rem;
  font-weight: 800;
}
.warehouse-order-details-page__status-pill :deep(.p-tag-label) {
  color: #fff;
}
.warehouse-order-details-page__deadline {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 1rem;
  border: 1px solid #fde68a;
  border-radius: 8px;
  padding: 0.85rem;
  background: #fffbeb;
  color: #92400e;
}
.warehouse-order-details-page__deadline.is-ok {
  border-color: #bbf7d0;
  background: #f0fdf4;
  color: #166534;
}
.warehouse-order-details-page__deadline.is-danger {
  border-color: #fecaca;
  background: #fef2f2;
  color: #991b1b;
}
.warehouse-order-details-page__deadline.is-muted {
  border-color: var(--warehouse-detail-border-soft);
  background: #f7f9fc;
  color: var(--warehouse-detail-muted);
}
.warehouse-order-details-page__deadline > span {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid currentColor;
  border-radius: 8px;
  background: rgb(255 255 255 / 68%);
}
.warehouse-order-details-page__deadline small {
  display: block;
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
}
.warehouse-order-details-page__deadline strong {
  display: block;
  margin-top: 0.15rem;
  font-size: 1.35rem;
  line-height: 1;
}
.warehouse-order-details-page__deadline p {
  margin: 0.3rem 0 0;
  font-size: 0.78rem;
  font-weight: 800;
}
.warehouse-order-details-page__stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
.warehouse-order-details-page__stats-grid article {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  padding: 0.85rem;
  background: #f7f9fc;
}
.warehouse-order-details-page__stats-grid article > span {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  background: #fff;
  color: var(--warehouse-detail-text);
}
.warehouse-order-details-page__stats-grid strong {
  display: block;
  font-size: 1.35rem;
  line-height: 1;
}
.warehouse-order-details-page__stats-grid small {
  display: block;
  margin-top: 0.25rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.78rem;
  font-weight: 700;
}
.warehouse-order-details-page__tabs {
  display: flex;
  gap: 0.4rem;
  padding: 0.75rem 1rem 0;
  border-bottom: 1px solid var(--warehouse-detail-border-soft);
  overflow-x: auto;
}
.warehouse-order-details-page__tab {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  padding: 0.55rem 0.8rem;
  background: transparent;
  color: var(--warehouse-detail-muted);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.15s ease,
    color 0.15s ease,
    border-color 0.15s ease;
}
.warehouse-order-details-page__tab:hover {
  background: #f7f9fc;
  color: var(--warehouse-detail-text);
}
.warehouse-order-details-page__tab.is-active {
  border-color: var(--warehouse-detail-border-soft);
  background: #fff;
  color: var(--warehouse-detail-text);
}
.warehouse-order-details-page__filters {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) repeat(2, minmax(170px, auto)) auto;
  gap: 0.65rem;
  align-items: center;
  margin: 1rem;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  padding: 0.75rem;
  background: #f7f9fc;
}
.warehouse-order-details-page__filters > label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  border: 1px solid var(--warehouse-detail-border);
  border-radius: 8px;
  padding: 0 0.7rem;
  background: #fff;
}
.warehouse-order-details-page__filters :deep(.p-inputtext) {
  width: 100%;
  min-width: 0;
  border: 0;
  box-shadow: none;
  background: transparent;
  font-weight: 700;
}
.warehouse-order-details-page__filters > span {
  color: var(--warehouse-detail-muted);
  font-size: 0.82rem;
  font-weight: 800;
  white-space: nowrap;
}
.warehouse-order-details-page__table-wrap {
  overflow: auto;
  margin: 0 1rem 1rem;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
}
.warehouse-order-details-page__empty-state {
  display: grid;
  place-items: center;
  gap: 0.45rem;
  min-height: 220px;
  margin: 0 1rem 1rem;
  border: 1px dashed var(--warehouse-detail-border);
  border-radius: 8px;
  padding: 2rem 1rem;
  color: var(--warehouse-detail-muted);
  text-align: center;
}
.warehouse-order-details-page__empty-state svg {
  color: #94a3b8;
}
.warehouse-order-details-page__empty-state strong {
  color: var(--warehouse-detail-text);
}
.warehouse-order-details-page__empty-state span {
  max-width: 360px;
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.4;
}
.warehouse-order-details-page__department-table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;
}
.warehouse-order-details-page__department-table th,
.warehouse-order-details-page__department-table td {
  padding: 0.72rem 0.8rem;
  border-bottom: 1px solid var(--warehouse-detail-border-soft);
  text-align: left;
  vertical-align: middle;
}
.warehouse-order-details-page__department-table th {
  background: #f7f9fc;
  color: var(--warehouse-detail-muted);
  font-size: 0.76rem;
  text-transform: uppercase;
}
.warehouse-order-details-page__department-table tr:last-child td {
  border-bottom: 0;
}
.warehouse-order-details-page__department-table :deep(.p-progressbar) {
  width: min(180px, 100%);
  height: 7px;
  margin-top: 0.4rem;
}
.warehouse-order-details-page__state {
  display: grid;
  place-items: center;
  gap: 10px;
  min-height: 300px;
  color: var(--warehouse-detail-muted);
}
.warehouse-order-details-page__item-action-list { display: grid; gap: .65rem; margin-top: 1rem; }
.warehouse-order-details-page__transport-dialog { display: grid; gap: 1rem; }
.warehouse-order-details-page__transport-intro { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: .8rem; align-items: center; border: 1px solid #dbeafe; border-radius: 10px; padding: .85rem; background: linear-gradient(135deg, #eff6ff, #f8fbff); }
.warehouse-order-details-page__transport-icon { display: grid; width: 44px; height: 44px; place-items: center; border-radius: 10px; background: #dbeafe; color: #2563eb; }
.warehouse-order-details-page__transport-intro strong { color: var(--warehouse-detail-text); font-size: .95rem; }
.warehouse-order-details-page__transport-intro p { margin: .2rem 0 0; color: var(--warehouse-detail-muted); font-size: .84rem; font-weight: 650; line-height: 1.4; }
.warehouse-order-details-page__transport-list { display: grid; gap: .55rem; }
.warehouse-order-details-page__transport-row { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(180px, .9fr) auto; gap: .75rem; align-items: end; border: 1px solid var(--warehouse-detail-border-soft); border-radius: 10px; padding: .7rem .75rem; background: #fff; }
.warehouse-order-details-page__transport-pallet { display: flex; gap: .6rem; align-items: center; min-width: 0; }
.warehouse-order-details-page__transport-pallet > span { display: grid; flex: 0 0 auto; width: 27px; height: 27px; place-items: center; border-radius: 50%; background: #eef2ff; color: #4338ca; font-size: .78rem; font-weight: 900; }
.warehouse-order-details-page__transport-pallet strong, .warehouse-order-details-page__transport-pallet small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.warehouse-order-details-page__transport-pallet small { margin-top: .1rem; color: var(--warehouse-detail-muted); font-size: .72rem; font-weight: 700; }
.warehouse-order-details-page__transport-row label { display: grid; gap: .3rem; color: var(--warehouse-detail-muted); font-size: .72rem; font-weight: 850; text-transform: uppercase; }
.warehouse-order-details-page__transport-row label :deep(.p-inputnumber), .warehouse-order-details-page__transport-row label :deep(.p-inputtext) { width: 100%; }
.warehouse-order-details-page__transport-add { justify-self: start; }
.warehouse-order-details-page__partial-dialog { display: grid; gap: .9rem; min-width: min(390px, calc(100vw - 5rem)); }
.warehouse-order-details-page__partial-summary { display: flex; align-items: center; justify-content: space-between; border: 1px solid var(--warehouse-detail-border-soft); border-radius: 8px; padding: .75rem; background: #f7f9fc; color: var(--warehouse-detail-muted); font-weight: 700; }
.warehouse-order-details-page__partial-summary strong { color: var(--warehouse-detail-text); font-size: 1.15rem; }
.warehouse-order-details-page__partial-dialog label { display: grid; gap: .4rem; color: var(--warehouse-detail-muted); font-size: .82rem; font-weight: 800; }
@media (max-width: 760px) {
  .warehouse-order-details-page__status-toolbar {
    grid-template-columns: 1fr;
  }
  .warehouse-order-details-page__detail-actions {
    justify-content: flex-start;
  }
  .warehouse-order-details-page__stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .warehouse-order-details-page__filters {
    grid-template-columns: 1fr 1fr;
  }
  .warehouse-order-details-page__transport-row {
    grid-template-columns: 1fr auto;
  }
  .warehouse-order-details-page__transport-row label {
    grid-column: 1 / -1;
  }
}
@media (max-width: 640px) {
  .warehouse-order-details-page__stats-grid,
  .warehouse-order-details-page__filters {
    grid-template-columns: 1fr;
  }
}
</style>
