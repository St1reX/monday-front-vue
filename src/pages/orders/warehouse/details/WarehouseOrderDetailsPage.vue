<script setup lang="ts">
import {
  Boxes,
  Download,
  FilePlus2,
  FolderOpen,
  Layers,
  Link,
  ListChecks,
  Package,
  PackageSearch,
  RefreshCw,
  Search,
  Settings2,
  Timer,
  Trash2,
  TriangleAlert,
} from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppToast } from '@/composables/useAppToast'
import WarehouseOrderFilesPanel from './components/WarehouseOrderFilesPanel.vue'
import WarehouseOrderItemsTable from './components/WarehouseOrderItemsTable.vue'
import WarehouseOrderItemFormDialog from './components/WarehouseOrderItemFormDialog.vue'
import WarehouseOrderStartCollectionDialog from './components/WarehouseOrderStartCollectionDialog.vue'
import WarehouseOrderTransportDialog from './components/WarehouseOrderTransportDialog.vue'
import { useWarehouseOrderDetailsActions } from './composables/useWarehouseOrderDetailsActions'
import { useWarehouseOrderDetailsData } from './composables/useWarehouseOrderDetailsData'
import { useWarehouseOrderDetailsItems } from './composables/useWarehouseOrderDetailsItems'
import { useWarehouseOrderDetailsWorkflow } from './composables/useWarehouseOrderDetailsWorkflow'
import {
  warehouseItemStatusCodes,
  warehouseOrderTypeLabel,
  warehouseOrderUsesPallets,
  warehouseOrderStatusCodes,
} from '@/constants/warehouse/warehouseWorkflow.const'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useWarehouseOrderSocket } from '../sockets/useWarehouseOrderSocket'

const itemActionsVisible = ref(false)
const itemFormVisible = ref(false)
const partialCollectionVisible = ref(false)
const selectedItem = ref<
  import('@/types/warehouse/responses/warehouse.response.types').WarehouseOrderItem | null
>(null)
const partialQuantity = ref<number | null>(null)
const errorPalletId = ref<number | null>(null)
const warehousePallets = ref<
  import('@/types/warehouse/responses/warehouse.response.types').WarehousePallet[]
>([])
const router = useRouter()
const toast = useAppToast()
const activeTab = ref<'items' | 'files' | 'management'>('items')
const { isPageLoadingVisible, itemStatuses, loadError, loadPageData, order, setOrder } =
  useWarehouseOrderDetailsData()
useWarehouseOrderSocket({
  page: 'warehouse-order-details',
  warehouseOrderId: () => order.value?.id ?? 0,
  refresh: () => loadPageData(),
})
const {
  canEditItemStatuses,
  departments,
  filteredItems,
  filters,
  isReadOnly,
  collectItem: collectItemRequest,
  uncollectItem,
} = useWarehouseOrderDetailsItems(order, itemStatuses, setOrder)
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
const canSendErrorToDepartment = computed(
  () => order.value?.status.code === warehouseOrderStatusCodes.inProductionShortages,
)
const canAddErrorToPallet = computed(() =>
  [warehouseOrderStatusCodes.collecting, warehouseOrderStatusCodes.inProductionShortages].includes(
    order.value?.status.code as never,
  ),
)
const canAddItem = computed(() => {
  const status = order.value?.status.code
  if (!status) return false
  if (status === warehouseOrderStatusCodes.inProductionShortages) return !order.value?.isSmallOrder
  return [warehouseOrderStatusCodes.new, warehouseOrderStatusCodes.readyForCollection, warehouseOrderStatusCodes.collecting].includes(status as never)
})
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

const {
  collectItem,
  confirmPalletCollection,
  confirmSmallPackageCollection,
  deleteOrder,
  orderAction,
  palletSelectionVisible,
  runOrderAction,
  smallPackages,
  smallPackageSelectionVisible,
  startCollectionVisible,
  transportDialogVisible,
  warehousePallets: collectionPallets,
} = useWarehouseOrderDetailsWorkflow(order, setOrder, collectItemRequest, loadPageData)
const selectedSmallPackageId = ref<number | null>(null)
const selectedCollectionPalletId = ref<number | null>(null)

watch(smallPackageSelectionVisible, (visible) => {
  if (visible) selectedSmallPackageId.value = null
})
watch(palletSelectionVisible, (visible) => {
  if (visible) selectedCollectionPalletId.value = null
})
const partialRemainingQuantity = computed(() => {
  if (!selectedItem.value || !partialQuantity.value) return null
  return selectedItem.value.quantity - partialQuantity.value
})

function collectPartially(
  item: import('@/types/warehouse/responses/warehouse.response.types').WarehouseOrderItem,
): void {
  selectedItem.value = item
  partialQuantity.value = 1
  partialCollectionVisible.value = true
}

async function addItem(input: { productId: number; quantity: number }): Promise<void> {
  if (!order.value) return
  setOrder(await warehouseApiClient.addItem(order.value.id, input))
  itemFormVisible.value = false
  toast.success('Dodano pozycję', 'Produkt został dodany do zamówienia.')
}

async function submitPartialCollection(): Promise<void> {
  if (
    !selectedItem.value ||
    !partialQuantity.value ||
    partialQuantity.value >= selectedItem.value.quantity
  )
    return
  await collectItem(selectedItem.value, partialQuantity.value)
  if (!palletSelectionVisible.value && !smallPackageSelectionVisible.value) {
    partialCollectionVisible.value = false
  }
}

async function completePalletCollection(palletId: number): Promise<void> {
  await confirmPalletCollection(palletId)
  partialCollectionVisible.value = false
}

async function completeSmallPackageCollection(packageId: number): Promise<void> {
  await confirmSmallPackageCollection(packageId)
  partialCollectionVisible.value = false
}

function openItemActions(
  item: import('@/types/warehouse/responses/warehouse.response.types').WarehouseOrderItem,
): void {
  selectedItem.value = item
  errorPalletId.value = null
  if (
    item.status.code === warehouseItemStatusCodes.error &&
    order.value &&
    warehouseOrderUsesPallets(order.value.orderType)
  ) {
    void warehouseApiClient
      .getPallets(order.value.id)
      .then((pallets) => (warehousePallets.value = pallets))
  }
  itemActionsVisible.value = true
}

function deleteItem(): void {
  if (!order.value || !selectedItem.value) return
  const item = selectedItem.value
  const departmentOrder = item.departmentOrder
  const deletesDepartmentOrder = departmentOrder?.itemCount === 1
  confirm.require({
    header: 'Usunąć pozycję z zamówienia?',
    message: deletesDepartmentOrder
      ? `To ostatnia pozycja zamówienia działowego ${departmentOrder?.name ?? `#${departmentOrder?.id}`}. Usunięte zostanie również całe zamówienie działowe wraz z jego przypisaniami.`
      : departmentOrder
        ? 'Pozycja zostanie trwale usunięta z zamówienia magazynowego oraz z powiązanego zamówienia działowego.'
        : 'Pozycja zostanie trwale usunięta z zamówienia magazynowego.',
    acceptLabel: 'Usuń',
    accept: async () => {
      await warehouseApiClient.deleteItem(order.value!.id, item.id)
      await loadPageData()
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
      toast.success(
        existingDepartmentOrder
          ? 'Pozycja została wysłana do działu'
          : 'Utworzono zamówienie działowe i wysłano pozycję',
      )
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
      await warehouseApiClient.addErrorItemToPallet(
        order.value!.id,
        selectedItem.value!.id,
        errorPalletId.value!,
      )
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
          <div class="warehouse-order-details-page__order-title">
            <span class="warehouse-order-details-page__order-icon"><Boxes :size="25" /></span>
            <div>
              <span class="warehouse-order-details-page__eyebrow">
                Magazyn · zamówienie {{ warehouseOrderTypeLabel(order.orderType).toLowerCase() }}
              </span>
              <h1>{{ order.company || order.orderNumber }}</h1>
              <p>Nr {{ order.orderNumber }}</p>
            </div>
          </div>
          <div class="warehouse-order-details-page__detail-actions">
            <Button v-if="!order.isInternalOrder" severity="secondary" outlined @click="goToPacking">
              <component :is="order.isSmallOrder ? Package : Boxes" :size="18" />
              <span>{{ order.isSmallOrder ? 'Paczki' : 'Palety' }}</span>
            </Button>
            <Button
              aria-label="Odśwież dane"
              severity="secondary"
              outlined
              @click="actions.refresh"
            >
              <RefreshCw :size="18" />
            </Button>
          </div>
        </header>
        <div class="warehouse-order-details-page__panel-body">
          <div class="warehouse-order-details-page__meta-badges">
            <span class="warehouse-order-details-page__meta-badge"
              >Utworzone <strong>{{ formatDateTime(order.createdAt) }}</strong></span
            >
            <span v-if="order.packingStartedAt" class="warehouse-order-details-page__meta-badge"
              >Pakowanie rozpoczęte
              <strong>{{ formatDateTime(order.packingStartedAt) }}</strong></span
            >
            <span v-if="order.distributedAt" class="warehouse-order-details-page__meta-badge"
              >Rozdzielone <strong>{{ formatDateTime(order.distributedAt) }}</strong></span
            >
            <span v-if="order.readyAt" class="warehouse-order-details-page__meta-badge"
              >Gotowe <strong>{{ formatDateTime(order.readyAt) }}</strong></span
            >
            <span v-if="order.archivedAt" class="warehouse-order-details-page__meta-badge"
              >{{ order.isInternalOrder ? 'Zarchiwizowane' : 'Wysłane' }}
              <strong>{{ formatDateTime(order.archivedAt) }}</strong></span
            >
            <span v-if="order.noPallets" class="warehouse-order-details-page__meta-badge is-mode"
              >Bez palet</span
            >
            <span
              v-if="order.invertedPacking"
              class="warehouse-order-details-page__meta-badge is-mode"
              >Inwersja pakowania</span
            >
          </div>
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
            <Button v-if="orderAction" :disabled="isReadOnly" @click="runOrderAction">
              <component :is="orderAction.icon" :size="18" />
              <span>{{ orderAction.label }}</span>
            </Button>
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
            <small>Pozycje magazynu, pliki i narzędzia administracyjne.</small>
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
            type="button"
            class="warehouse-order-details-page__tab"
            :class="{ 'is-active': activeTab === 'files' }"
            :aria-selected="activeTab === 'files'"
            @click="activeTab = 'files'"
          >
            <FolderOpen :size="17" /> Pliki
          </button>
          <button
            type="button"
            class="warehouse-order-details-page__tab"
            :class="{ 'is-active': activeTab === 'management' }"
            :aria-selected="activeTab === 'management'"
            @click="activeTab = 'management'"
          >
            <Settings2 :size="17" /> Zarządzanie
          </button>
        </nav>
        <template v-if="activeTab === 'items'">
          <div class="warehouse-order-details-page__tab-toolbar">
            <div>
              <h3>Pozycje magazynowe</h3>
              <p>Przeglądaj i obsługuj produkty przypisane do zamówienia.</p>
            </div>
            <Button v-if="canAddItem" label="Dodaj pozycję ręcznie" @click="itemFormVisible = true"><FilePlus2 :size="17" /></Button>
          </div>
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
        <section
          v-else-if="activeTab === 'files'"
          class="warehouse-order-details-page__tab-content"
        >
          <header class="warehouse-order-details-page__tab-content-header">
            <span><FolderOpen :size="19" /></span>
            <div>
              <h3>Pliki zamówienia</h3>
              <p>Dokumenty, zestawienia i materiały potrzebne do realizacji.</p>
            </div>
          </header>
          <WarehouseOrderFilesPanel :order-id="order.id" />
        </section>
        <section v-else class="warehouse-order-details-page__tab-content">
          <header class="warehouse-order-details-page__tab-content-header">
            <span><Settings2 :size="19" /></span>
            <div>
              <h3>Zarządzanie zamówieniem</h3>
              <p>Narzędzia administracyjne i akcje pomocnicze.</p>
            </div>
          </header>
          <div class="warehouse-order-details-page__management-actions">
            <Button outlined @click="actions.exportProducts">
              <Download :size="18" />
              <span
                ><strong>Pobierz zestawienie produktów</strong
                ><small>Utwórz plik XLSX z pozycjami magazynu.</small></span
              >
            </Button>
            <Button outlined @click="copyPublicLink">
              <Link :size="18" />
              <span
                ><strong>Kopiuj link dla kontrahenta</strong
                ><small>Udostępnij publiczny podgląd realizacji zamówienia.</small></span
              >
            </Button>
          </div>
          <div class="warehouse-order-details-page__danger-zone">
            <div>
              <strong>Strefa niebezpieczna</strong>
              <small>Usunięcie zamówienia jest trwałe i obejmuje jego powiązane dane.</small>
            </div>
            <Button label="Usuń zamówienie" severity="danger" outlined @click="deleteOrder"
              ><Trash2 :size="17"
            /></Button>
          </div>
        </section>
      </section>
    </template>

    <WarehouseOrderStartCollectionDialog
      v-model:visible="startCollectionVisible"
      :order="order"
      @updated="setOrder"
    />
    <WarehouseOrderItemFormDialog v-model:visible="itemFormVisible" @save="addItem" />
    <WarehouseOrderTransportDialog
      v-model:visible="transportDialogVisible"
      :order="order"
      @updated="setOrder"
    />
    <Dialog
      v-model:visible="smallPackageSelectionVisible"
      modal
      header="Wybierz paczkę dla pozycji"
      :draggable="false"
      :style="{ width: 'min(520px, calc(100vw - 2rem))' }"
    >
      <div class="warehouse-order-details-page__package-selection">
        <div class="warehouse-order-details-page__collection-intro">
          <Package :size="22" />
          <div>
            <strong>{{ selectedItem?.product.skuCode ?? 'Pozycja magazynowa' }}</strong
            ><span>Wybierz paczkę, do której trafi zbierana pozycja.</span>
          </div>
        </div>
        <div class="warehouse-order-details-page__container-options">
          <button
            v-for="warehousePackage in smallPackages"
            :key="warehousePackage.id"
            type="button"
            :class="{ 'is-selected': selectedSmallPackageId === warehousePackage.id }"
            @click="selectedSmallPackageId = warehousePackage.id"
          >
            <span class="warehouse-order-details-page__container-icon"><Package :size="20" /></span>
            <span
              ><strong>{{ warehousePackage.name }}</strong
              ><small
                >{{ warehousePackage.summary.quantity }} szt. ·
                {{ warehousePackage.summary.totalWeightKg.toFixed(2) }} kg</small
              ></span
            >
            <span class="warehouse-order-details-page__container-check" aria-hidden="true">✓</span>
          </button>
        </div>
      </div>
      <template #footer>
        <Button
          label="Anuluj"
          severity="secondary"
          text
          @click="smallPackageSelectionVisible = false"
        />
        <Button
          label="Oznacz jako zebrane"
          :disabled="!selectedSmallPackageId"
          @click="completeSmallPackageCollection(selectedSmallPackageId!)"
        />
      </template>
    </Dialog>
    <Dialog
      v-model:visible="palletSelectionVisible"
      modal
      header="Wybierz paletę dla pozycji"
      :draggable="false"
      :style="{ width: 'min(520px, calc(100vw - 2rem))' }"
    >
      <div class="warehouse-order-details-page__package-selection">
        <div class="warehouse-order-details-page__collection-intro">
          <Layers :size="22" />
          <div>
            <strong>{{ selectedItem?.product.skuCode ?? 'Pozycja magazynowa' }}</strong
            ><span>Wybierz paletę, do której trafi zbierana pozycja.</span>
          </div>
        </div>
        <div class="warehouse-order-details-page__container-options">
          <button
            v-for="pallet in collectionPallets"
            :key="pallet.id"
            type="button"
            :class="{ 'is-selected': selectedCollectionPalletId === pallet.id }"
            @click="selectedCollectionPalletId = pallet.id"
          >
            <span class="warehouse-order-details-page__container-icon"><Layers :size="20" /></span>
            <span
              ><strong>{{ pallet.name }}</strong
              ><small
                >{{ pallet.summary.quantity }} szt. ·
                {{ pallet.summary.totalWeightKg.toFixed(2) }} kg</small
              ></span
            >
            <span class="warehouse-order-details-page__container-check" aria-hidden="true">✓</span>
          </button>
        </div>
      </div>
      <template #footer>
        <Button label="Anuluj" severity="secondary" text @click="palletSelectionVisible = false" />
        <Button
          label="Oznacz jako zebrane"
          :disabled="!selectedCollectionPalletId"
          @click="completePalletCollection(selectedCollectionPalletId!)"
        />
      </template>
    </Dialog>
    <Dialog
      v-model:visible="partialCollectionVisible"
      modal
      header="Zbierz częściowo"
      :draggable="false"
      :style="{ width: 'min(460px, calc(100vw - 2rem))' }"
    >
      <p>
        Pozycja: <strong>{{ selectedItem?.product.skuCode }}</strong
        >. Pozostała część nadal będzie niezebrana.
      </p>
      <div class="warehouse-order-details-page__partial-dialog">
        <div class="warehouse-order-details-page__partial-summary">
          <span>Do zebrania</span><strong>{{ selectedItem?.quantity ?? 0 }} szt.</strong>
        </div>
        <label>
          <span>Ilość zebrana</span>
          <input
            v-model.number="partialQuantity"
            class="warehouse-order-details-page__partial-quantity-input"
            type="number"
            min="1"
            :max="(selectedItem?.quantity ?? 1) - 1"
            step="1"
            inputmode="numeric"
            aria-label="Ilość zebrana"
          />
        </label>
        <Message v-if="partialRemainingQuantity !== null" severity="info"
          >Niezebrane pozostanie: <strong>{{ partialRemainingQuantity }} szt.</strong></Message
        >
      </div>
      <template #footer
        ><Button
          label="Anuluj"
          severity="secondary"
          text
          @click="partialCollectionVisible = false" /><Button
          label="Zapisz podział"
          :disabled="!partialQuantity"
          @click="submitPartialCollection"
      /></template>
    </Dialog>
    <Dialog
      v-model:visible="itemActionsVisible"
      modal
      header="Akcje pozycji"
      :draggable="false"
      class="warehouse-order-item-actions-dialog"
    >
      <div class="warehouse-order-details-page__item-actions-dialog">
        <header class="warehouse-order-details-page__item-actions-summary">
          <div class="warehouse-order-details-page__item-actions-icon"><Package :size="21" /></div>
          <div>
            <strong>{{ selectedItem?.product.skuCode }}</strong>
            <span>{{ selectedItem?.product.model }}</span>
            <small
              >{{ selectedItem?.product.department.name }} ·
              {{ selectedItem?.quantity }} szt.</small
            >
          </div>
          <Tag
            v-if="selectedItem"
            :value="selectedItem.status.label"
            :style="{ backgroundColor: selectedItem.status.color || '#607086' }"
            class="warehouse-order-details-page__item-actions-status"
          />
        </header>

        <section
          v-if="selectedItem?.status.code === warehouseItemStatusCodes.error"
          class="warehouse-order-details-page__item-actions-section"
        >
          <Message severity="error">{{
            selectedItem.errorReason || 'Pozycja wymaga decyzji magazynu.'
          }}</Message>
          <div class="warehouse-order-details-page__item-action-list">
            <Button
              v-if="canSendErrorToDepartment"
              severity="secondary"
              outlined
              @click="sendErrorItemToDepartment"
            >
              <span>Wyślij do działu</span>
            </Button>
            <template v-if="order && warehouseOrderUsesPallets(order.orderType) && canAddErrorToPallet">
              <Select
                v-model="errorPalletId"
                :options="warehousePallets"
                option-label="name"
                option-value="id"
                placeholder="Wybierz paletę magazynową"
              />
              <Button
                severity="secondary"
                outlined
                :disabled="!errorPalletId"
                @click="addErrorItemToPallet"
              >
                <span>Dodaj do palety magazynowej</span>
              </Button>
            </template>
          </div>
        </section>

        <section class="warehouse-order-details-page__item-actions-danger-zone">
          <div>
            <strong>Usunięcie pozycji</strong>
            <p>Akcja jest trwała i usuwa także wszystkie jej powiązania.</p>
          </div>
          <Button severity="danger" outlined @click="deleteItem">
            <Trash2 :size="17" />
            <span>Usuń z zamówienia</span>
          </Button>
        </section>
      </div>
      <template #footer
        ><Button label="Zamknij" severity="secondary" text @click="itemActionsVisible = false"
      /></template>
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
  gap: 1.15rem;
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
  overflow: hidden;
  border: 1px solid #dfe7f0;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 10px 24px rgb(15 23 42 / 5%);
}
.warehouse-order-details-page__panel-header {
  padding: 1.15rem 1.25rem;
  border-bottom: 1px solid var(--warehouse-detail-border-soft);
}
.warehouse-order-details-page__panel-header--meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom-color: #dfe7f0;
  background: linear-gradient(120deg, #fff 0%, #f7faff 100%);
}
.warehouse-order-details-page__panel-header h1,
.warehouse-order-details-page__panel-header h2,
.warehouse-order-details-page__panel-header p,
.warehouse-order-details-page__panel-header small {
  margin: 0;
}
.warehouse-order-details-page__panel-header h1 {
  color: var(--warehouse-detail-text);
  font-size: clamp(1.35rem, 2vw, 1.7rem);
  letter-spacing: -0.025em;
  line-height: 1.2;
}
.warehouse-order-details-page__panel-header h2 {
  font-size: 1.05rem;
  letter-spacing: -0.01em;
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
  padding: 1.15rem 1.25rem 1.25rem;
}
.warehouse-order-details-page__order-title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.85rem;
}
.warehouse-order-details-page__order-icon {
  display: grid;
  width: 52px;
  height: 52px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 13px;
  background: var(--app-primary);
  color: #fff;
  box-shadow: 0 8px 16px color-mix(in srgb, var(--app-primary) 25%, transparent);
}
.warehouse-order-details-page__eyebrow {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--app-primary);
  font-size: 0.73rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.warehouse-order-details-page__meta-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.warehouse-order-details-page__meta-badge {
  display: inline-flex;
  gap: 0.35rem;
  min-height: 30px;
  align-items: center;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 999px;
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
  border-radius: 12px;
  padding: 0.9rem 1rem;
  background: linear-gradient(180deg, #fff, #f7faff);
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
  border-radius: 12px;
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
  border-radius: 12px;
  padding: 0.85rem;
  background: #f7f9fc;
}
.warehouse-order-details-page__stats-grid article > span {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 10px;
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
  padding: 0.8rem 1.25rem 0;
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
  border-radius: 9px 9px 0 0;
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
.warehouse-order-details-page__tab-toolbar,
.warehouse-order-details-page__tab-content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.warehouse-order-details-page__tab-toolbar {
  margin: 1.15rem 1.25rem 0;
}
.warehouse-order-details-page__tab-toolbar h3,
.warehouse-order-details-page__tab-toolbar p,
.warehouse-order-details-page__tab-content-header h3,
.warehouse-order-details-page__tab-content-header p {
  margin: 0;
}
.warehouse-order-details-page__tab-toolbar h3,
.warehouse-order-details-page__tab-content-header h3 {
  color: var(--warehouse-detail-text);
  font-size: 1rem;
}
.warehouse-order-details-page__tab-toolbar p,
.warehouse-order-details-page__tab-content-header p {
  margin-top: 0.25rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.84rem;
  font-weight: 700;
}
.warehouse-order-details-page__disabled-action {
  display: grid;
  justify-items: end;
  gap: 0.25rem;
  flex: 0 0 auto;
}
.warehouse-order-details-page__disabled-action small {
  color: var(--warehouse-detail-muted);
  font-size: 0.72rem;
  font-weight: 700;
}
.warehouse-order-details-page__tab-content {
  display: grid;
  gap: 1rem;
  margin: 1.15rem 1.25rem 1.25rem;
}
.warehouse-order-details-page__tab-content-header {
  justify-content: flex-start;
}
.warehouse-order-details-page__tab-content-header > span {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 9px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}
.warehouse-order-details-page__management-actions {
  display: grid;
  gap: 0.65rem;
}
.warehouse-order-details-page__management-actions :deep(.p-button) {
  min-height: 68px;
  justify-content: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  text-align: left;
}
.warehouse-order-details-page__management-actions strong,
.warehouse-order-details-page__management-actions small {
  display: block;
}
.warehouse-order-details-page__management-actions small {
  margin-top: 0.18rem;
  color: var(--warehouse-detail-muted);
  font-weight: 600;
}
.warehouse-order-details-page__danger-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.5rem;
  border: 1px solid #fecaca;
  border-radius: 12px;
  padding: 1rem;
  background: #fff7f7;
}
.warehouse-order-details-page__danger-zone strong,
.warehouse-order-details-page__danger-zone small {
  display: block;
}
.warehouse-order-details-page__danger-zone strong {
  color: #991b1b;
}
.warehouse-order-details-page__danger-zone small {
  margin-top: 0.2rem;
  color: #b91c1c;
  font-size: 0.82rem;
  font-weight: 650;
}
.warehouse-order-details-page__filters {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) repeat(2, minmax(170px, auto)) auto;
  gap: 0.65rem;
  align-items: center;
  margin: 1.15rem 1.25rem 1rem;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 12px;
  padding: 0.75rem;
  background: #f7f9fc;
}
.warehouse-order-details-page__filters > label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  border: 1px solid var(--warehouse-detail-border);
  border-radius: 9px;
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
  margin: 0 1.25rem 1.25rem;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 12px;
}
.warehouse-order-details-page__empty-state {
  display: grid;
  place-items: center;
  gap: 0.45rem;
  min-height: 220px;
  margin: 0 1.25rem 1.25rem;
  border: 1px dashed var(--warehouse-detail-border);
  border-radius: 12px;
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
.warehouse-order-details-page__state {
  display: grid;
  place-items: center;
  gap: 10px;
  min-height: 300px;
  color: var(--warehouse-detail-muted);
}
.warehouse-order-details-page__item-actions-dialog {
  display: grid;
  gap: 1rem;
  min-width: min(460px, calc(100vw - 4rem));
}
.warehouse-order-details-page__item-actions-summary {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  padding: 0.85rem;
  border: 1px solid var(--warehouse-detail-border);
  border-radius: 12px;
  background: linear-gradient(135deg, #f8fbff, #fff);
}
.warehouse-order-details-page__item-actions-icon {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: var(--color-primary-100);
  color: var(--app-primary);
  line-height: 0;
}
.warehouse-order-details-page__item-actions-icon :deep(svg) {
  display: block;
}
.warehouse-order-details-page__item-actions-summary strong,
.warehouse-order-details-page__item-actions-summary span,
.warehouse-order-details-page__item-actions-summary small {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-order-details-page__item-actions-summary strong {
  color: var(--warehouse-detail-text);
  font-size: 0.95rem;
}
.warehouse-order-details-page__item-actions-summary span {
  margin-top: 0.12rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.81rem;
  font-weight: 700;
}
.warehouse-order-details-page__item-actions-summary small {
  margin-top: 0.24rem;
  color: #8492a5;
  font-size: 0.72rem;
  font-weight: 750;
}
.warehouse-order-details-page__item-actions-status,
.warehouse-order-details-page__item-actions-status :deep(.p-tag-label) {
  color: #fff !important;
  font-weight: 800;
  white-space: nowrap;
}
.warehouse-order-details-page__item-actions-section {
  display: grid;
  gap: 0.75rem;
}
.warehouse-order-details-page__item-actions-section :deep(.p-message) {
  margin: 0;
}
.warehouse-order-details-page__item-action-list {
  display: grid;
  gap: 0.55rem;
}
.warehouse-order-details-page__item-action-list :deep(.p-button),
.warehouse-order-details-page__item-actions-danger-zone :deep(.p-button) {
  justify-content: center;
  width: 100%;
}
.warehouse-order-details-page__item-actions-danger-zone {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem;
  align-items: center;
  border: 1px solid #fecaca;
  border-radius: 12px;
  padding: 0.85rem;
  background: #fff8f8;
}
.warehouse-order-details-page__item-actions-danger-zone strong {
  display: block;
  color: #991b1b;
  font-size: 0.88rem;
}
.warehouse-order-details-page__item-actions-danger-zone p {
  margin: 0.2rem 0 0;
  color: #b45353;
  font-size: 0.75rem;
  font-weight: 650;
  line-height: 1.35;
}
.warehouse-order-details-page__item-actions-danger-zone :deep(.p-button) {
  width: auto;
  white-space: nowrap;
}
.warehouse-order-details-page__package-selection {
  display: grid;
  gap: 1rem;
}
.warehouse-order-details-page__collection-intro {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  padding: 0.8rem;
  border: 1px solid var(--color-primary-200);
  border-radius: 10px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}
.warehouse-order-details-page__collection-intro > svg {
  justify-self: center;
}
.warehouse-order-details-page__collection-intro strong,
.warehouse-order-details-page__collection-intro span {
  display: block;
}
.warehouse-order-details-page__collection-intro strong {
  color: var(--warehouse-detail-text);
  font-size: 0.92rem;
}
.warehouse-order-details-page__collection-intro span {
  margin-top: 0.15rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.8rem;
  font-weight: 650;
}
.warehouse-order-details-page__container-options {
  display: grid;
  gap: 0.55rem;
  max-height: 330px;
  overflow: auto;
  padding: 0.1rem;
}
.warehouse-order-details-page__container-options button {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 24px;
  gap: 0.7rem;
  align-items: center;
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--warehouse-detail-border);
  border-radius: 9px;
  background: #fff;
  color: var(--warehouse-detail-text);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}
.warehouse-order-details-page__container-options button:hover {
  border-color: var(--app-primary);
  background: var(--color-primary-50);
}
.warehouse-order-details-page__container-options button.is-selected {
  border-color: var(--app-primary);
  background: var(--color-primary-50);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--app-primary) 16%, transparent);
}
.warehouse-order-details-page__container-options strong,
.warehouse-order-details-page__container-options small {
  display: block;
}
.warehouse-order-details-page__container-options strong {
  font-size: 0.9rem;
}
.warehouse-order-details-page__container-options small {
  margin-top: 0.16rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.74rem;
  font-weight: 700;
}
.warehouse-order-details-page__container-icon,
.warehouse-order-details-page__container-check {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 8px;
  background: var(--color-primary-100);
  color: var(--app-primary);
}
.warehouse-order-details-page__container-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #e2e8f0;
  color: transparent;
  font-size: 0.8rem;
  font-weight: 900;
}
.warehouse-order-details-page__container-options
  button.is-selected
  .warehouse-order-details-page__container-check {
  background: var(--app-primary);
  color: #fff;
}
.warehouse-order-details-page__partial-dialog {
  display: grid;
  gap: 0.9rem;
  min-width: min(390px, calc(100vw - 5rem));
}
.warehouse-order-details-page__partial-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid var(--warehouse-detail-border-soft);
  border-radius: 8px;
  padding: 0.75rem;
  background: #f7f9fc;
  color: var(--warehouse-detail-muted);
  font-weight: 700;
}
.warehouse-order-details-page__partial-summary strong {
  color: var(--warehouse-detail-text);
  font-size: 1.15rem;
}
.warehouse-order-details-page__partial-dialog label {
  display: grid;
  gap: 0.4rem;
  color: var(--warehouse-detail-muted);
  font-size: 0.82rem;
  font-weight: 800;
}
.warehouse-order-details-page__partial-quantity-input {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  border: 2px solid var(--app-primary);
  border-radius: 8px;
  padding: 0.55rem 0.7rem;
  background: #fff;
  color: var(--warehouse-detail-text);
  font: inherit;
  font-size: 1rem;
  font-weight: 800;
  outline: none;
}
.warehouse-order-details-page__partial-quantity-input:focus {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--app-primary) 20%, transparent);
}
@media (max-width: 760px) {
  .warehouse-order-details-page__item-actions-dialog {
    min-width: 0;
  }
  .warehouse-order-details-page__item-actions-danger-zone {
    grid-template-columns: 1fr;
    gap: 0.7rem;
  }
  .warehouse-order-details-page__item-actions-danger-zone :deep(.p-button) {
    width: 100%;
  }
  .warehouse-order-details-page__panel-header--meta {
    align-items: flex-start;
    flex-direction: column;
  }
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
  .warehouse-order-details-page__tab-toolbar,
  .warehouse-order-details-page__danger-zone {
    align-items: flex-start;
    flex-direction: column;
  }
  .warehouse-order-details-page__disabled-action {
    justify-items: start;
  }
}
@media (max-width: 640px) {
  .warehouse-order-details-page__panel-header,
  .warehouse-order-details-page__panel-body {
    padding-inline: 1rem;
  }
  .warehouse-order-details-page__stats-grid,
  .warehouse-order-details-page__filters {
    grid-template-columns: 1fr;
  }
  .warehouse-order-details-page__tabs {
    padding-inline: 1rem;
  }
  .warehouse-order-details-page__filters,
  .warehouse-order-details-page__table-wrap,
  .warehouse-order-details-page__empty-state,
  .warehouse-order-details-page__tab-content,
  .warehouse-order-details-page__tab-toolbar {
    margin-inline: 1rem;
  }
}
</style>
