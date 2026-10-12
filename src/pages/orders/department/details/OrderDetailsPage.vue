<script setup lang="ts">
import {
  Boxes,
  ClipboardList,
  Download,
  Printer,
  ClipboardCheck,
  FilterX,
  LockKeyhole,
  RefreshCw,
  Search,
  Scissors,
  Settings2,
  Truck,
  Zap,
} from '@lucide/vue'
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import BlockingActionDialog from '@/components/common/BlockingActionDialog.vue'
import OrderItemFormDialog from './components/OrderItemFormDialog.vue'
import OrderItemsTable from './components/OrderItemsTable.vue'
import CuttingPalletsDialog from './components/CuttingPalletsDialog.vue'
import { useOrderDetailsPage } from './composables/useOrderDetailsPage'
import { useOrderItemsPrint } from './composables/useOrderItemsPrint'
import { useOrderItemsTableColumns } from './composables/useOrderItemsTableColumns'
import { getDepartmentBadgeStyle } from '@/constants/departments'
import { warehouseOrderUsesPallets } from '@/constants/warehouse/warehouseWorkflow.const'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { saveDownloadedFile } from '@/api/files/download'
import { useAppToast } from '@/composables/useAppToast'
import { useAuthStore } from '@/stores/auth.store'
import type { CuttingPalletItemUpdate, OrderItem } from '@/types/orders/responses/orders.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import AppImage from '@/components/common/AppImage.vue'

const activePanel = ref<'filters' | 'actions' | 'control'>('filters')
const cuttingPalletsVisible = ref(false)
const isDownloadingDxfArchive = ref(false)
const tableColumnsDialogVisible = ref(false)
const visibleTableColumns = ref<string[]>([...defaultVisibleTableColumns])
const imagePreviewVisible = ref(false)
const imagePreviewUrl = ref<string | undefined>()
const imagePreviewTitle = ref('')
const authStore = useAuthStore()
const { orderItemsTableColumns, visibleTableColumns } = useOrderItemsTableColumns(
  computed(() => authStore.user?.id),
)
const toast = useAppToast()
const { printOrderItems } = useOrderItemsPrint()

const {
  assigneeFilterOptions,
  canSaveForm,
  canSendToWarehouse,
  changeItemLaser,
  changeItemPallet,
  changeItemStatus,
  changeItemAssignee,
  clearFilters,
  confirmReadyForWarehouse,
  dialogVisible,
  filteredItems,
  filters,
  form,
  formError,
  formatDate,
  goToPallets,
  isPageLoadingVisible,
  isOrderLocked,
  lockedItemIds,
  readyForWarehouseConfirmed,
  readyForWarehouseDialogVisible,
  readyForWarehouseErrors,
  isSaving,
  items,
  laserOptions,
  loadPageData,
  lockedOrderDialogVisible,
  openEditDialog,
  order,
  pallets,
  palletAssignmentOptions,
  palletOptions,
  saveItem,
  statusOptions,
  summary,
  userOptions,
} = useOrderDetailsPage()

const requiredPace = computed(() => {
  if (!order.value?.dateTo) return 'Brak dat'

  const end = new Date(`${order.value.dateTo.slice(0, 10)}T00:00:00.000Z`)
  if (Number.isNaN(end.getTime())) return 'Brak dat'

  const today = new Date()
  const todayStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  const daysLeft = Math.ceil((end.getTime() - todayStart.getTime()) / 86_400_000) + 1

  if (daysLeft <= 0) return 'Brak czasu'

  const totalQuantity = items.value.reduce((sum, item) => sum + item.quantity, 0)
  const finishedItems = items.value.filter((item) => item.status?.isTerminal)
  const finishedQuantity = finishedItems.reduce((sum, item) => sum + item.quantity, 0)
  const finishedTodayQuantity = finishedItems
    .filter((item) => item.finishedAt?.slice(0, 10) === todayStart.toISOString().slice(0, 10))
    .reduce((sum, item) => sum + item.quantity, 0)

  return `${((totalQuantity - finishedQuantity + finishedTodayQuantity) / daysLeft).toFixed(2)} szt./dzień`
})

const canUsePallets = computed(() =>
  !order.value?.sourceWarehouseOrderType || warehouseOrderUsesPallets(order.value.sourceWarehouseOrderType),
)
function updateCuttingPalletItem(updatedItem: CuttingPalletItemUpdate): void {
  items.value = items.value.map((item) =>
    item.id === updatedItem.id
      ? { ...item, status: updatedItem.status, updatedAt: updatedItem.updatedAt }
      : item,
  )
}

function openImagePreview(item: OrderItem): void {
  const imageUrl = resolveBackendAssetUrl(item.product.imagePath || item.product.thumbnailPath)
  if (!imageUrl) return

  imagePreviewUrl.value = imageUrl
  imagePreviewTitle.value = item.product.model
  imagePreviewVisible.value = true
}

async function downloadDxfArchive(): Promise<void> {
  if (!order.value || isDownloadingDxfArchive.value) return

  isDownloadingDxfArchive.value = true
  try {
    const archive = await ordersApiClient.downloadOrderDxfArchive(order.value.id)
    if (!archive) {
      toast.warning('Brak plików DXF', 'Żadna pozycja tego zamówienia nie ma dostępnego pliku DXF.')
      return
    }

    saveDownloadedFile(archive)
  } finally {
    isDownloadingDxfArchive.value = false
  }
}

function printFilteredItems(): void {
  if (!order.value || !filteredItems.value.length) {
    toast.warning('Brak pozycji', 'Zmień filtry, aby wydrukować przynajmniej jedną pozycję.')
    return
  }

  if (printOrderItems({ order: order.value, items: filteredItems.value, pallets: pallets.value })) return

  toast.warning('Nie udało się otworzyć wydruku', 'Zezwól przeglądarce na otwieranie nowych kart.')
}
</script>

<template>
  <main class="order-details-page">
    <section class="order-details-page__toolbar" data-tour="order-details-header">
      <div class="order-details-page__title">
        <span class="order-details-page__title-mark">
          <ClipboardList :size="23" />
        </span>
        <div>
          <Tag
            :value="order?.department.name ?? 'Zamówienie'"
            :style="getDepartmentBadgeStyle(order?.department.slug)"
          />
          <h1>{{ order?.name || `Zamówienie #${order?.id ?? ''}` }}</h1>
          <p>{{ order?.company || order?.contractor?.name || 'Bez kontrahenta' }}</p>
        </div>
      </div>

      <div class="order-details-page__actions">
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          :disabled="isOrderLocked"
          @click="loadPageData"
        >
          <RefreshCw :size="18" />
        </Button>
        <Button
          type="button"
          label="Zgłoś gotowość"
          :disabled="!canSendToWarehouse"
          @click="confirmReadyForWarehouse"
        >
          <Truck :size="18" />
          Zgłoś gotowość
        </Button>
      </div>
    </section>

    <div v-if="isPageLoadingVisible" class="order-details-page__state">
      <ProgressSpinner />
      <span>Ładuję szczegóły zamówienia...</span>
    </div>

    <Message v-else-if="!order" severity="error"> Nie znaleziono zamówienia. </Message>

    <template v-else>
      <section
        class="order-details-page__summary"
        aria-label="Podsumowanie zamówienia"
        data-tour="order-details-summary"
      >
        <div>
          <ClipboardList :size="18" />
          <span>Pozycje</span>
          <strong>{{ summary.totalItems }}</strong>
        </div>
        <div>
          <Zap :size="18" />
          <span>Tempo wymagane</span>
          <strong>{{ requiredPace }}</strong>
        </div>
        <div v-if="canUsePallets">
          <Boxes :size="18" />
          <span>Palety</span>
          <strong>{{ summary.palletCount }}</strong>
        </div>
      </section>

      <section class="order-details-page__meta">
        <div>
          <span>Termin</span>
          <strong>{{ formatDate(order.dateTo) }}</strong>
        </div>
        <div>
          <span>Ilość łącznie</span>
          <strong>{{ summary.totalQuantity }} szt.</strong>
        </div>
        <div>
          <span>Gotowe</span>
          <strong>{{ summary.finishedQuantity }} szt.</strong>
        </div>
        <div class="order-details-page__progress">
          <span>Postęp zamówienia</span>
          <strong>{{ summary.progress }}%</strong>
          <ProgressBar :value="summary.progress" :show-value="false" />
        </div>
      </section>

      <section class="order-details-page__workbench">
        <nav
          class="order-details-page__segments"
          aria-label="Narzędzia zamówienia"
          data-tour="order-details-panels"
        >
          <button
            type="button"
            :class="{ 'is-active': activePanel === 'filters' }"
            @click="activePanel = 'filters'"
          >
            <Search :size="16" />
            <span>Filtry</span>
          </button>
          <button
            type="button"
            :class="{ 'is-active': activePanel === 'actions' }"
            @click="activePanel = 'actions'"
          >
            <span>Akcje</span>
          </button>
          <button
            type="button"
            :class="{ 'is-active': activePanel === 'control' }"
            @click="activePanel = 'control'"
          >
            <ClipboardCheck :size="16" />
            <span>Kontrola</span>
          </button>
        </nav>

        <div
          v-if="activePanel === 'filters'"
          class="order-details-page__filters"
          data-tour="order-details-filters"
        >
          <span class="order-details-page__search">
            <Search :size="17" />
            <InputText
              v-model="filters.search"
              placeholder="Szukaj po SKU, modelu, osobie, palecie, laserze lub uwagach"
            />
          </span>
          <Select
            v-model="filters.status"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            placeholder="Status"
            show-clear
          />
          <Select
            v-model="filters.laserId"
            :options="laserOptions"
            option-label="label"
            option-value="value"
            placeholder="Laser"
          />
          <Select
            v-if="canUsePallets"
            v-model="filters.palletId"
            :options="palletOptions"
            option-label="label"
            option-value="value"
            placeholder="Paleta"
          />
          <Select
            v-model="filters.assignedToId"
            :options="assigneeFilterOptions"
            option-label="label"
            option-value="value"
            placeholder="Osoba"
          />
          <Button
            type="button"
            class="order-details-page__clear-filters"
            severity="secondary"
            outlined
            label="Wyczyść"
            :disabled="isOrderLocked"
            @click="clearFilters"
          >
            <FilterX :size="17" />
          </Button>
        </div>

        <div v-else-if="activePanel === 'actions'" class="order-details-page__panel-actions">
          <button v-if="canUsePallets" type="button" class="order-details-page__action-card" @click="goToPallets">
            <Boxes :size="18" />
            <strong>Palety</strong>
          </button>
          <button type="button" class="order-details-page__action-card" @click="cuttingPalletsVisible = true">
            <Scissors :size="18" />
            <strong>Palety cięcia</strong>
          </button>
          <button
            type="button"
            class="order-details-page__action-card"
            :disabled="isDownloadingDxfArchive"
            @click="downloadDxfArchive"
          >
            <Download :size="18" />
            <strong>{{ isDownloadingDxfArchive ? 'Przygotowuję DXF...' : 'Pobierz wszystkie DXF' }}</strong>
          </button>
          <button type="button" class="order-details-page__action-card" @click="printFilteredItems">
            <Printer :size="18" />
            <strong>Drukuj tabelę</strong>
          </button>
        </div>

        <div v-else class="order-details-page__panel-actions">
          <button
            type="button"
            class="order-details-page__action-card"
            @click="tableColumnsDialogVisible = true"
          >
            <Settings2 :size="18" />
            <strong>Widok tabeli</strong>
          </button>
          <button
            type="button"
            class="order-details-page__action-card"
            :disabled="isOrderLocked"
            @click="loadPageData"
          >
            <RefreshCw :size="18" />
            <strong>Odśwież dane</strong>
          </button>
        </div>
      </section>

      <section class="order-details-page__table-wrap" data-tour="order-details-items">
        <div class="order-details-page__table-head">
          <div>
            <strong>Pozycje zamówienia</strong>
            <span>{{ filteredItems.length }} z {{ summary.totalItems }} pozycji</span>
          </div>
        </div>

        <OrderItemsTable
          :disabled="isOrderLocked"
          :items="filteredItems"
          :locked-item-ids="lockedItemIds"
          :laser-options="laserOptions"
          :pallet-options="palletAssignmentOptions"
          :status-options="statusOptions"
          :user-options="userOptions"
          :visible-columns="visibleTableColumns"
          @edit="openEditDialog"
          @preview-image="openImagePreview"
          @update-assignee="changeItemAssignee"
          @update-laser="changeItemLaser"
          @update-pallet="changeItemPallet"
          @update-status="changeItemStatus"
        />
      </section>
    </template>

    <OrderItemFormDialog
      v-model:visible="dialogVisible"
      :can-save="canSaveForm && !isOrderLocked"
      :error="formError"
      :form="form"
      :is-saving="isSaving"
      :laser-options="laserOptions"
      :pallet-options="palletAssignmentOptions"
      :status-options="statusOptions"
      :user-options="userOptions"
      @save="saveItem"
    />

    <CuttingPalletsDialog
      v-model:visible="cuttingPalletsVisible"
      :disabled="isOrderLocked"
      :order="order"
      @item-updated="updateCuttingPalletItem"
    />

    <Dialog
      v-model:visible="tableColumnsDialogVisible"
      modal
      header="Widok tabeli"
      :draggable="false"
      :style="{ width: 'min(440px, calc(100vw - 24px))' }"
    >
      <div class="order-details-page__table-columns-dialog">
        <p>Wybierz kolumny widoczne w tabeli. Ustawienie zapisuje się tylko dla Twojego konta.</p>
        <label
          v-for="column in orderItemsTableColumns"
          :key="column.key"
          class="order-details-page__table-column-option"
          :class="{ 'is-locked': column.locked }"
        >
          <Checkbox
            v-model="visibleTableColumns"
            :input-id="`order-items-table-column-${column.key}`"
            :value="column.key"
            :disabled="column.locked"
          />
          <span>{{ column.label }}</span>
          <Tag v-if="column.locked" value="Wymagana" severity="secondary" rounded />
        </label>
      </div>
    </Dialog>

    <Dialog
      v-model:visible="imagePreviewVisible"
      modal
      :draggable="false"
      :header="imagePreviewTitle"
      class="order-details-page__image-dialog"
      :style="{ width: 'min(860px, calc(100vw - 24px))' }"
      :content-style="{
        display: 'grid',
        placeItems: 'center',
        height: 'min(68vh, 620px)',
        overflow: 'hidden',
      }"
    >
      <div class="order-details-page__image-preview">
        <AppImage
          v-if="imagePreviewUrl"
          :source="imagePreviewUrl"
          :alt="imagePreviewTitle"
          variant="full"
          fit="contain"
        />
      </div>
    </Dialog>

    <BlockingActionDialog
      v-model:visible="readyForWarehouseDialogVisible"
      v-model:confirmed="readyForWarehouseConfirmed"
      eyebrow="Uwaga: to zgłosi zamówienie na magazyn"
      title="Zamówienie zostanie przekazane do magazynu"
      confirm-label="Zgłoś do magazynu"
      confirmation-label="Potwierdzam, że wszystkie pozycje są skończone, przypisane do palet, a palety są zgłoszone do odbioru."
      :warnings="[
        'Po zatwierdzeniu zamówienie przejdzie w status wysłany na magazyn.',
        'Backend odrzuci zgłoszenie, jeśli jakakolwiek pozycja nie ma terminalnego statusu.',
        'Backend odrzuci zgłoszenie, jeśli produkt nie ma palety albo paleta nie jest zgłoszona do odbioru.',
      ]"
      :errors="readyForWarehouseErrors"
      :is-loading="isSaving"
      @confirm="confirmReadyForWarehouse"
    />

    <Dialog
      v-model:visible="lockedOrderDialogVisible"
      modal
      :draggable="false"
      class="order-details-page__locked-dialog"
      :style="{ width: 'min(620px, calc(100vw - 24px))' }"
    >
      <div class="order-details-page__locked-content">
        <span class="order-details-page__locked-icon"><LockKeyhole :size="28" /></span>
        <div class="order-details-page__locked-copy">
          <span>Tryb podglądu</span>
          <h2>Zamówienie jest nieedytowalne</h2>
          <p>
            Zostało już zgłoszone na magazyn albo jest archiwalne. Nadal możesz sprawdzić jego
            dane, ale nie możesz zmieniać pozycji, palet ani parametrów.
          </p>
        </div>
        <div class="order-details-page__locked-actions">
          <Button type="button" label="Rozumiem" @click="lockedOrderDialogVisible = false" />
        </div>
      </div>
    </Dialog>
  </main>
</template>

<style scoped>
.order-details-page {
  display: grid;
  gap: 16px;
}

.order-details-page__toolbar,
.order-details-page__table-wrap,
.order-details-page__workbench,
.order-details-page__meta,
.order-details-page__summary > div {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
}

.order-details-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
}

.order-details-page__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 13px;
}

.order-details-page__title-mark {
  width: 50px;
  height: 50px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.order-details-page__title h1 {
  margin: 7px 0 0;
  color: var(--app-text);
  font-size: 1.7rem;
  font-weight: 950;
  line-height: 1.08;
}

.order-details-page__title p {
  margin: 5px 0 0;
  color: var(--app-text-muted);
  font-size: 0.9rem;
  font-weight: 750;
}

.order-details-page__actions,
.order-details-page__table-head div:last-child {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.order-details-page__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.order-details-page__summary > div {
  min-height: 78px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 9px;
  padding: 13px;
}

.order-details-page__summary span,
.order-details-page__meta span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-details-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.2rem;
  font-weight: 950;
}

.order-details-page__meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(150px, auto)) minmax(220px, 1fr);
  gap: 12px;
  padding: 14px;
}

.order-details-page__meta > div {
  display: grid;
  gap: 5px;
}

.order-details-page__meta strong {
  color: var(--app-text);
  font-weight: 900;
}

.order-details-page__progress :deep(.p-progressbar) {
  height: 10px;
}

.order-details-page__workbench {
  display: grid;
  gap: 12px;
  padding: 12px;
}

.order-details-page__segments {
  width: max-content;
  max-width: 100%;
  display: inline-flex;
  gap: 5px;
  padding: 5px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
  overflow-x: auto;
}

.order-details-page__segments button {
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 900;
  white-space: nowrap;
}

.order-details-page__segments button:hover,
.order-details-page__segments button.is-active {
  border-color: rgba(18, 31, 104, 0.18);
  background: var(--color-white);
  color: var(--app-primary);
}

.order-details-page__filters,
.order-details-page__panel-actions {
  min-height: 44px;
}

.order-details-page__filters {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(280px, 1fr) repeat(4, minmax(150px, 190px)) auto;
  gap: 9px;
}

.order-details-page__search {
  position: relative;
  display: flex;
  align-items: center;
  height: 38px;
}

.order-details-page__search svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.order-details-page__search :deep(input) {
  width: 100%;
  padding-left: 38px;
}

.order-details-page__filters :deep(.p-inputtext),
.order-details-page__filters :deep(.p-select) {
  height: 38px;
  min-height: 38px;
}

.order-details-page__filters :deep(.p-inputtext),
.order-details-page__filters :deep(.p-select-label) {
  line-height: 1;
}

.order-details-page__filters :deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
}

.order-details-page__clear-filters {
  height: 38px;
  min-height: 38px;
  align-self: center;
}

.order-details-page__clear-filters :deep(.p-button-label) {
  line-height: 1;
}

.order-details-page__panel-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.order-details-page__action-card {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text);
  cursor: pointer;
}

.order-details-page__action-card svg {
  color: var(--app-primary);
}

.order-details-page__action-card strong {
  font-size: 0.9rem;
  font-weight: 950;
}

.order-details-page__action-card:hover {
  border-color: rgba(18, 31, 104, 0.2);
  background: var(--color-primary-50);
}

.order-details-page__action-card:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.order-details-page__action-card.is-success svg {
  color: var(--app-success);
}

.order-details-page__table-wrap {
  overflow: hidden;
}

.order-details-page__table-columns-dialog {
  display: grid;
  gap: 8px;
}

.order-details-page__table-columns-dialog > p {
  margin: 0 0 6px;
  color: var(--app-text-muted);
  font-size: 0.88rem;
  line-height: 1.45;
}

.order-details-page__table-column-option {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  color: var(--app-text);
  cursor: pointer;
  font-weight: 800;
}

.order-details-page__table-column-option.is-locked {
  cursor: not-allowed;
  color: var(--app-text-muted);
}

.order-details-page__table-column-option :deep(.p-tag) {
  margin-left: auto;
  font-size: 0.68rem;
}

.order-details-page__image-preview {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.order-details-page__image-preview :deep(img) {
  display: block;
  width: auto !important;
  height: auto !important;
  max-width: 100% !important;
  max-height: 100% !important;
  object-fit: contain !important;
  border-radius: 8px;
}

.order-details-page__image-preview :deep(.app-image__placeholder) {
  width: 100%;
  height: 100%;
  border-radius: 8px;
}

.order-details-page__table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--app-border);
}

.order-details-page__table-head div:first-child {
  display: grid;
  gap: 2px;
}

.order-details-page__table-head strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-details-page__table-head span {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.order-details-page__state {
  min-height: 340px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

.order-details-page__locked-dialog :deep(.p-dialog-header) {
  display: none;
}

.order-details-page__locked-dialog :deep(.p-dialog-content) {
  padding: 0;
}

.order-details-page__locked-content {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 18px;
  padding: 24px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text);
}

.order-details-page__locked-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-details-page__locked-copy {
  display: grid;
  gap: 6px;
}

.order-details-page__locked-copy > span {
  color: var(--app-primary);
  font-size: 0.72rem;
  font-weight: 950;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.order-details-page__locked-copy h2 {
  margin: 0;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
}

.order-details-page__locked-copy p {
  margin: 0;
  color: var(--app-text-muted);
  font-weight: 750;
  line-height: 1.45;
}

.order-details-page__locked-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1120px) {
  .order-details-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-details-page__actions {
    justify-content: flex-start;
  }

  .order-details-page__summary,
  .order-details-page__meta,
  .order-details-page__filters {
    grid-template-columns: 1fr 1fr;
  }

}

@media (max-width: 520px) {
  .order-details-page__locked-content {
    grid-template-columns: 1fr;
  }

  .order-details-page__locked-actions > * {
    flex: 1;
  }
}

@media (max-width: 640px) {
  .order-details-page__summary,
  .order-details-page__meta,
  .order-details-page__filters {
    grid-template-columns: 1fr;
  }

  .order-details-page__table-head {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
