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
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { warehouseAccess } from '@/constants/access'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { copyTextToClipboard } from '@/utils/browser/copyTextToClipboard'
import { formatDate, formatDateTimeWithComma as formatDateTime } from '@/utils/date/formatDate'
import { getStatusColor } from '@/utils/styles/statusUtils'
import WarehouseOrderFilesPanel from './components/WarehouseOrderFilesPanel.vue'
import WarehouseOrderItemActionsDialog from './components/WarehouseOrderItemActionsDialog.vue'
import WarehouseOrderItemsTable from './components/WarehouseOrderItemsTable.vue'
import WarehouseOrderItemFormDialog from './components/WarehouseOrderItemFormDialog.vue'
import WarehouseOrderStartCollectionDialog from './components/WarehouseOrderStartCollectionDialog.vue'
import WarehouseOrderTransportDialog from './components/WarehouseOrderTransportDialog.vue'
import { useWarehouseOrderDetailsActions } from './composables/useWarehouseOrderDetailsActions'
import { useWarehouseOrderDetailsData } from './composables/useWarehouseOrderDetailsData'
import { useWarehouseOrderDetailsItems } from './composables/useWarehouseOrderDetailsItems'
import { useWarehouseOrderDetailsWorkflow } from './composables/useWarehouseOrderDetailsWorkflow'
import {
  warehouseOrderTypeLabel,
  warehouseOrderStatusCodes,
} from '@/constants/warehouse/warehouseWorkflow.const'
import { useWarehouseOrderSocket } from '../sockets/useWarehouseOrderSocket'


const itemActionsVisible = ref(false)
const itemFormVisible = ref(false)
const partialCollectionVisible = ref(false)
const selectedItem = ref<
  import('@/types/warehouse/responses/warehouse.response.types').WarehouseOrderItem | null
>(null)
const partialQuantity = ref<number | null>(null)
const router = useRouter()
const { canAccess } = useRequireAccess()
const canWriteWarehouse = computed(() => canAccess(warehouseAccess.write))
const canManageWarehouse = computed(() => canAccess(warehouseAccess.manage))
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
const canAddItem = computed(() => {
  const status = order.value?.status.code
  if (!status) return false
  return canWriteWarehouse.value && !isReadOnly.value && [
    warehouseOrderStatusCodes.new,
    warehouseOrderStatusCodes.readyForCollection,
    warehouseOrderStatusCodes.collecting,
    warehouseOrderStatusCodes.inProductionShortages,
    warehouseOrderStatusCodes.waitingForTransport,
  ].includes(status as never)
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
  if (!canWriteWarehouse.value) return
  selectedItem.value = item
  partialQuantity.value = 1
  partialCollectionVisible.value = true
}

async function addItem(
  input: import('@/types/warehouse/requests/warehouse.request.types').WarehouseOrderItemInput,
): Promise<void> {
  if (!canWriteWarehouse.value || !order.value) return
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
  if (!canWriteWarehouse.value) return
  selectedItem.value = item
  itemActionsVisible.value = true
}

async function copyPublicLink(): Promise<void> {
  if (!order.value?.publicShareToken) return

  const path = router.resolve({
    name: 'warehouse-order-public',
    params: { token: order.value.publicShareToken },
  }).href
  const link = new URL(path, window.location.origin).href

  await copyTextToClipboard(link)
  toast.success('Link skopiowany', 'Możesz przekazać go kontrahentowi.')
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
            <Button v-if="canWriteWarehouse && !order.isInternalOrder" severity="secondary" outlined :disabled="isReadOnly" @click="goToPacking">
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
          <Message v-if="isReadOnly" class="warehouse-order-details-page__archived-message" severity="warn" :closable="false">
            To zamówienie jest archiwalne. Możesz przeglądać jego dane, ale wszystkie akcje edycji i realizacji są zablokowane.
          </Message>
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
            <span v-if="order.noContainers" class="warehouse-order-details-page__meta-badge is-mode"
              >{{ order.isSmallOrder ? 'Bez paczek' : 'Bez palet' }}</span
            >
            <span
              v-if="order.invertedPacking"
              class="warehouse-order-details-page__meta-badge is-mode"
              >Inwersja pakowania</span
            >
          </div>
          <div v-if="order.noContainers" class="warehouse-order-details-page__no-pallets">
            <span><TriangleAlert :size="19" /></span>
            <div>
              <strong>{{ order.isSmallOrder ? 'Zamówienie zbierane bez paczek' : 'Zamówienie zbierane bez palet' }}</strong>
              <p v-if="order.isSmallOrder">Przygotowanie transportu przypisze wszystkie pozycje do P01.</p>
              <p v-else>Pozycje będą przypisane do M01, a wagi kolejnych palet wpisywane ręcznie.</p>
            </div>
          </div>
          <div class="warehouse-order-details-page__status-toolbar">
            <div>
              <p>Aktualny status</p>
              <Tag
                :value="order.status.label"
                :style="{ backgroundColor: getStatusColor(order.status), color: 'var(--color-white)' }"
                class="warehouse-order-details-page__status-pill"
              />
            </div>
            <Button v-if="canWriteWarehouse && orderAction" :disabled="isReadOnly" @click="runOrderAction">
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
              :can-manage-items="canWriteWarehouse"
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
          <WarehouseOrderFilesPanel :can-write="canWriteWarehouse" :order-id="order.id" :is-read-only="isReadOnly" />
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
            <Button v-if="canManageWarehouse" label="Usuń zamówienie" severity="danger" outlined :disabled="isReadOnly" @click="deleteOrder"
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
    <WarehouseOrderItemFormDialog
      v-if="order"
      v-model:visible="itemFormVisible"
      :order="order"
      @save="addItem"
    />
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
    <WarehouseOrderItemActionsDialog
      v-model:visible="itemActionsVisible"
      :order="order"
      :item="selectedItem"
      :refresh-order="loadPageData"
    />
  </main>
</template>

<style scoped>
.warehouse-order-details-page {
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-panel);
}
.warehouse-order-details-page__panel-header {
  padding: 1.15rem 1.25rem;
  border-bottom: 1px solid var(--app-border);
}
.warehouse-order-details-page__panel-header--meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom-color: var(--app-border);
  background: linear-gradient(120deg, var(--app-surface) 0%, var(--app-surface-tinted) 100%);
}
.warehouse-order-details-page__panel-header h1,
.warehouse-order-details-page__panel-header h2,
.warehouse-order-details-page__panel-header p,
.warehouse-order-details-page__panel-header small {
  margin: 0;
}
.warehouse-order-details-page__panel-header h1 {
  color: var(--app-text-heading);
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
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
}
.warehouse-order-details-page__panel-body {
  padding: 1.15rem 1.25rem 1.25rem;
}
.warehouse-order-details-page__archived-message {
  margin: 0 0 1rem;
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
  color: var(--app-on-primary);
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-pill);
  padding: 0.35rem 0.55rem;
  background: var(--app-bg);
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}
.warehouse-order-details-page__meta-badge strong {
  color: var(--app-text-heading);
}
.warehouse-order-details-page__meta-badge.is-mode {
  border-color: var(--app-warning-border);
  background: var(--app-warning-bg);
  color: var(--app-warning-strong);
}
.warehouse-order-details-page__no-pallets {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 0.85rem;
  align-items: start;
  margin-bottom: 1rem;
  border: 1px solid var(--app-danger-border);
  border-left: 5px solid var(--app-danger);
  border-radius: var(--app-radius-md);
  padding: 0.95rem;
  background: var(--app-danger-bg);
  color: var(--app-danger-strong);
}
.warehouse-order-details-page__no-pallets > span {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--app-radius-md);
  background: var(--app-danger-border);
  color: var(--app-danger-strong);
}
.warehouse-order-details-page__no-pallets strong,
.warehouse-order-details-page__no-pallets p {
  margin: 0;
}
.warehouse-order-details-page__no-pallets p {
  margin-top: 0.2rem;
  color: var(--app-danger-strong);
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 0.9rem 1rem;
  background: linear-gradient(180deg, var(--app-surface), var(--app-surface-tinted));
}
.warehouse-order-details-page__status-toolbar p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
}
.warehouse-order-details-page__status-pill {
  min-height: 40px;
  margin-top: 0.35rem;
  padding: 0.65rem 0.95rem;
  color: var(--color-white) !important;
  font-size: 0.92rem;
  font-weight: 800;
}
.warehouse-order-details-page__status-pill :deep(.p-tag-label) {
  color: var(--color-white);
}
.warehouse-order-details-page__deadline {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 1rem;
  border: 1px solid var(--app-warning-border);
  border-radius: var(--app-radius-lg);
  padding: 0.85rem;
  background: var(--app-warning-bg);
  color: var(--app-warning-strong);
}
.warehouse-order-details-page__deadline.is-ok {
  border-color: var(--app-success-border);
  background: var(--app-success-bg);
  color: var(--app-success-strong);
}
.warehouse-order-details-page__deadline.is-danger {
  border-color: var(--app-danger-border);
  background: var(--app-danger-bg);
  color: var(--app-danger-strong);
}
.warehouse-order-details-page__deadline.is-muted {
  border-color: var(--app-border);
  background: var(--app-bg);
  color: var(--app-text-muted);
}
.warehouse-order-details-page__deadline > span {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid currentColor;
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--app-surface) 68%, transparent);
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 0.85rem;
  background: var(--app-bg);
}
.warehouse-order-details-page__stats-grid article > span {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  color: var(--app-text-heading);
}
.warehouse-order-details-page__stats-grid strong {
  display: block;
  font-size: 1.35rem;
  line-height: 1;
}
.warehouse-order-details-page__stats-grid small {
  display: block;
  margin-top: 0.25rem;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}
.warehouse-order-details-page__tabs {
  display: flex;
  gap: 0.4rem;
  padding: 0.8rem 1.25rem 0;
  border-bottom: 1px solid var(--app-border);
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
  color: var(--app-text-muted);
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
  background: var(--app-bg);
  color: var(--app-text-heading);
}
.warehouse-order-details-page__tab.is-active {
  border-color: var(--app-border);
  background: var(--app-surface);
  color: var(--app-text-heading);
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
  color: var(--app-text-heading);
  font-size: 1rem;
}
.warehouse-order-details-page__tab-toolbar p,
.warehouse-order-details-page__tab-content-header p {
  margin-top: 0.25rem;
  color: var(--app-text-muted);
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
  color: var(--app-text-muted);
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
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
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
  color: var(--app-text-muted);
  font-weight: 600;
}
.warehouse-order-details-page__danger-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.5rem;
  border: 1px solid var(--app-danger-border);
  border-radius: var(--app-radius-lg);
  padding: 1rem;
  background: var(--app-danger-bg);
}
.warehouse-order-details-page__danger-zone strong,
.warehouse-order-details-page__danger-zone small {
  display: block;
}
.warehouse-order-details-page__danger-zone strong {
  color: var(--app-danger-strong);
}
.warehouse-order-details-page__danger-zone small {
  margin-top: 0.2rem;
  color: var(--app-danger-strong);
  font-size: 0.82rem;
  font-weight: 650;
}
.warehouse-order-details-page__filters {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) repeat(2, minmax(170px, auto)) auto;
  gap: 0.65rem;
  align-items: center;
  margin: 1.15rem 1.25rem 1rem;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 0.75rem;
  background: var(--app-bg);
}
.warehouse-order-details-page__filters > label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 0 0.7rem;
  background: var(--app-surface);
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
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
  white-space: nowrap;
}
.warehouse-order-details-page__table-wrap {
  overflow: auto;
  margin: 0 1.25rem 1.25rem;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
}
.warehouse-order-details-page__empty-state {
  display: grid;
  place-items: center;
  gap: 0.45rem;
  min-height: 220px;
  margin: 0 1.25rem 1.25rem;
  border: 1px dashed var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 2rem 1rem;
  color: var(--app-text-muted);
  text-align: center;
}
.warehouse-order-details-page__empty-state svg {
  color: var(--app-text-muted);
}
.warehouse-order-details-page__empty-state strong {
  color: var(--app-text-heading);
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
  color: var(--app-text-muted);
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
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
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
  color: var(--app-text-heading);
  font-size: 0.92rem;
}
.warehouse-order-details-page__collection-intro span {
  margin-top: 0.15rem;
  color: var(--app-text-muted);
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  color: var(--app-text-heading);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}
.warehouse-order-details-page__container-options button:hover {
  border-color: var(--app-primary);
  background: var(--app-primary-bg);
}
.warehouse-order-details-page__container-options button.is-selected {
  border-color: var(--app-primary);
  background: var(--app-primary-bg);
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
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 700;
}
.warehouse-order-details-page__container-icon,
.warehouse-order-details-page__container-check {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.warehouse-order-details-page__container-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--app-border);
  color: transparent;
  font-size: 0.8rem;
  font-weight: 900;
}
.warehouse-order-details-page__container-options
  button.is-selected
  .warehouse-order-details-page__container-check {
  background: var(--app-primary);
  color: var(--app-on-primary);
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
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 0.75rem;
  background: var(--app-bg);
  color: var(--app-text-muted);
  font-weight: 700;
}
.warehouse-order-details-page__partial-summary strong {
  color: var(--app-text-heading);
  font-size: 1.15rem;
}
.warehouse-order-details-page__partial-dialog label {
  display: grid;
  gap: 0.4rem;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
}
.warehouse-order-details-page__partial-quantity-input {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  border: 2px solid var(--app-primary);
  border-radius: var(--app-radius-md);
  padding: 0.55rem 0.7rem;
  background: var(--app-surface);
  color: var(--app-text-heading);
  font: inherit;
  font-size: 1rem;
  font-weight: 800;
  outline: none;
}
.warehouse-order-details-page__partial-quantity-input:focus {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--app-primary) 20%, transparent);
}
@media (max-width: 760px) {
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
