<script setup lang="ts">
import {
  Boxes,
  ClipboardList,
  CopyCheck,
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
  Wrench,
  Zap,
} from '@lucide/vue'
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'

import AnimatedProgressBar from '@/components/common/AnimatedProgressBar.vue'
import BlockingActionDialog from '@/components/common/BlockingActionDialog.vue'
import AppImagePreviewDialog from '@/components/common/AppImagePreviewDialog.vue'
import TableColumnSettingsDialog from '@/components/common/TableColumnSettingsDialog.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import OrderItemFormDialog from './components/OrderItemFormDialog.vue'
import OrderItemsMachineAssignmentDialog from './components/OrderItemsMachineAssignmentDialog.vue'
import OrderItemsTable from './components/OrderItemsTable.vue'
import OrderItemDuplicatesDialog, {
  type OrderItemDuplicate,
} from './components/OrderItemDuplicatesDialog.vue'
import CuttingPalletsDialog from './components/CuttingPalletsDialog.vue'
import { useOrderDetailsPage } from './composables/useOrderDetailsPage'
import { useOrderItemsPrint } from './composables/useOrderItemsPrint'
import {
  useTableColumns,
  type TableColumnDefinition,
  type TableHeightSettings,
} from '@/composables/ui/tables/useTableColumns'
import { warehouseOrderUsesPallets } from '@/constants/warehouse/warehouseWorkflow.const'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { saveDownloadedFile } from '@/api/files/download'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useImagePreview } from '@/composables/media/useImagePreview'
import { useAuthStore } from '@/stores/auth.store'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { ordersAccess } from '@/constants/access'
import { copyTextToClipboard } from '@/utils/browser/copyTextToClipboard'
import type {
  CuttingPalletItemUpdate,
  OrderItem,
} from '@/types/orders/responses/orders.response.types'


const activePanel = ref<'filters' | 'actions' | 'control'>('filters')
const cuttingPalletsVisible = ref(false)
const isDownloadingProductFilesArchive = ref(false)
const tableColumnsDialogVisible = ref(false)
const duplicateDialogVisible = ref(false)
const isLoadingDuplicates = ref(false)
const duplicateItemsByProductId = ref(new Map<number, OrderItemDuplicate[]>())
const selectedDuplicateItem = ref<OrderItem | null>(null)
const { imagePreviewTitle, imagePreviewUrl, imagePreviewVisible, openImagePreview } =
  useImagePreview()
const authStore = useAuthStore()
const { canAccess } = useRequireAccess()
const orderItemsTableColumns: TableColumnDefinition[] = [
  { key: 'product', label: 'Nazwa', locked: true },
  { key: 'dimensions', label: 'Wymiar' },
  { key: 'image', label: 'Zdjęcie' },
  { key: 'quantity', label: 'Ilość' },
  { key: 'status', label: 'Status' },
  { key: 'laser', label: 'Laser / gilotyna' },
  { key: 'assignee', label: 'Osoba' },
  { key: 'pallet', label: 'Paleta' },
  { key: 'notes', label: 'Uwagi' },
  { key: 'actions', label: 'Akcje', locked: true },
]
const tableHeightSettings: TableHeightSettings = {
  min: 300,
  max: 1000,
  step: 10,
  defaultValue: 600,
}
const { columnOrder, orderedColumns, visibleColumnKeys, tableHeight } = useTableColumns(
  computed(() => `monday:table-columns:v1:order-items:${authStore.user?.id ?? 'anonymous'}`),
  orderItemsTableColumns,
  { tableHeight: tableHeightSettings },
)
const toast = useAppToast()
const { printOrderItems } = useOrderItemsPrint()

const {
  assignMachineToUnassignedItems,
  machineAssignmentDialogVisible,
  isAssigningMachine,
  machines,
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
  goToPalletsToAdd,
  isPageLoadingVisible,
  isOrderLocked,
  lockedItemIds,
  readyForWarehouseConfirmed,
  readyForWarehouseDialogVisible,
  readyForWarehouseErrors,
  isSaving,
  items,
  machineOptions,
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
  const todayStart = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  )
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

const canUsePallets = computed(
  () =>
    !order.value?.sourceWarehouseOrderType ||
    warehouseOrderUsesPallets(order.value.sourceWarehouseOrderType),
)
const orderStatistics = computed(() => [
  { icon: ClipboardList, label: 'Pozycje', value: summary.value.totalItems },
  { icon: Zap, label: 'Tempo wymagane', value: requiredPace.value },
  { icon: Scissors, label: 'Bez przypisanej maszyny', value: summary.value.itemsWithoutLaser, attention: summary.value.itemsWithoutLaser > 0 },
  ...(canUsePallets.value
    ? [{ icon: Boxes, label: 'Palety', value: summary.value.palletCount }]
    : []),
])
const duplicateProductIds = computed(() => new Set(duplicateItemsByProductId.value.keys()))
const selectedItemDuplicates = computed(() =>
  selectedDuplicateItem.value
    ? (duplicateItemsByProductId.value.get(selectedDuplicateItem.value.productId) ?? [])
    : [],
)
const selectedCurrentOrderDuplicate = computed<OrderItemDuplicate | null>(() => {
  if (!order.value || !selectedDuplicateItem.value) return null

  const skuCode = selectedDuplicateItem.value.product.skuCode.trim()
  if (!skuCode) return null

  return {
    orderId: order.value.id,
    orderName: order.value.name || `Zamówienie #${order.value.id}`,
    company: order.value.company || order.value.contractor?.name || null,
    dateTo: order.value.dateTo,
    quantity: items.value
      .filter((item) => item.product.skuCode.trim() === skuCode)
      .reduce((total, item) => total + item.quantity, 0),
  }
})
const canEditOrder = computed(
  () =>
    Boolean(order.value) &&
    canAccess(ordersAccess.edit) &&
    authStore.hasDepartmentAccess(order.value!.department.slug),
)
function updateCuttingPalletItem(updatedItem: CuttingPalletItemUpdate): void {
  items.value = items.value.map((item) =>
    item.id === updatedItem.id
      ? { ...item, status: updatedItem.status, updatedAt: updatedItem.updatedAt }
      : item,
  )
}

async function markDuplicateProducts(): Promise<void> {
  if (!order.value || isLoadingDuplicates.value) return

  isLoadingDuplicates.value = true
  try {
    const departmentOrders = await ordersApiClient.getOrders({
      departmentId: order.value.departmentId,
      type: 'standard',
      isArchived: false,
    })
    const otherOrders = departmentOrders.filter(
      (departmentOrder) => departmentOrder.id !== order.value?.id,
    )
    const otherItemsByOrder: Record<number, OrderItem[]> = otherOrders.length
      ? await ordersApiClient.getItemsBatch(
          otherOrders.map((departmentOrder) => departmentOrder.id),
        )
      : {}
    const duplicatesBySku = new Map<string, OrderItemDuplicate[]>()
    const duplicatesByProductId = new Map<number, OrderItemDuplicate[]>()

    otherOrders.forEach((departmentOrder) => {
      const duplicatesByOrder = new Map<string, OrderItemDuplicate>()
      const otherOrderItems = otherItemsByOrder[departmentOrder.id] ?? []

      otherOrderItems.forEach((otherItem) => {
        const skuCode = otherItem.product.skuCode.trim()
        if (!skuCode) return

        const duplicate = duplicatesByOrder.get(skuCode)
        if (duplicate) {
          duplicate.quantity += otherItem.quantity
          return
        }

        duplicatesByOrder.set(skuCode, {
          orderId: departmentOrder.id,
          orderName: departmentOrder.name || `Zamówienie #${departmentOrder.id}`,
          company: departmentOrder.company || departmentOrder.contractor?.name || null,
          dateTo: departmentOrder.dateTo,
          quantity: otherItem.quantity,
        })
      })

      duplicatesByOrder.forEach((duplicate, skuCode) => {
        const duplicates = duplicatesBySku.get(skuCode) ?? []
        duplicates.push(duplicate)
        duplicatesBySku.set(skuCode, duplicates)
      })
    })

    items.value.forEach((item) => {
      const skuCode = item.product.skuCode.trim()
      const duplicates = duplicatesBySku.get(skuCode)

      if (skuCode && duplicates?.length) {
        duplicatesByProductId.set(item.productId, duplicates)
      }
    })

    duplicateItemsByProductId.value = duplicatesByProductId
  } catch {
    toast.error('Nie udało się sprawdzić duplikatów')
  } finally {
    isLoadingDuplicates.value = false
  }
}

function showItemDuplicates(item: OrderItem): void {
  if (!duplicateItemsByProductId.value.has(item.productId)) return

  selectedDuplicateItem.value = item
  duplicateDialogVisible.value = true
}

async function downloadProductFilesArchive(): Promise<void> {
  if (!order.value || isDownloadingProductFilesArchive.value) return

  isDownloadingProductFilesArchive.value = true
  try {
    const archive = await ordersApiClient.downloadOrderProductFilesArchive(order.value.id)
    if (!archive) {
      toast.warning(
        'Brak plików produktów',
        'Żadna pozycja tego zamówienia nie ma dostępnych plików produktu.',
      )
      return
    }

    saveDownloadedFile(archive)
  } finally {
    isDownloadingProductFilesArchive.value = false
  }
}

function printFilteredItems(): void {
  if (!order.value || !filteredItems.value.length) {
    toast.warning('Brak pozycji', 'Zmień filtry, aby wydrukować przynajmniej jedną pozycję.')
    return
  }

  if (printOrderItems({ order: order.value, items: filteredItems.value, pallets: pallets.value }))
    return

  toast.warning('Nie udało się otworzyć wydruku', 'Zezwól przeglądarce na otwieranie nowych kart.')
}

async function copySku(skuCode: string): Promise<void> {
  if (!skuCode) return

  await copyTextToClipboard(skuCode)
  toast.info('SKU skopiowane', skuCode)
}
</script>

<template>
  <main class="order-details-page">
    <AppPageHeader
      data-tour="order-details-header"
      :eyebrow="order?.department.name ?? 'Zamówienie'"
      :title="order?.name || `Zamówienie #${order?.id ?? ''}`"
      :description="order?.company || order?.contractor?.name || 'Bez kontrahenta'"
      :icon="ClipboardList"
    >
      <template #actions>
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
          v-if="canEditOrder"
          type="button"
          label="Zgłoś gotowość"
          :disabled="!canSendToWarehouse"
          @click="confirmReadyForWarehouse"
        >
          <Truck :size="18" />
          Zgłoś gotowość
        </Button>
      </template>
    </AppPageHeader>

    <div v-if="isPageLoadingVisible" class="order-details-page__state">
      <ProgressSpinner />
      <span>Ładuję szczegóły zamówienia...</span>
    </div>

    <Message v-else-if="!order" severity="error"> Nie znaleziono zamówienia. </Message>

    <template v-else>
      <AppStatistics
        aria-label="Podsumowanie zamówienia"
        :items="orderStatistics"
        data-tour="order-details-summary"
      />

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
          <AnimatedProgressBar :value="summary.progress" aria-label="Postęp zamówienia" />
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
            <Wrench :size="16" />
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
          <button v-if="canUsePallets" type="button" @click="goToPallets">
            <Boxes :size="16" />
            <span>Palety</span>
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
              placeholder="Szukaj po SKU, modelu, uwagach lub wymiarze"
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
            :options="machineOptions"
            option-label="label"
            option-value="value"
            placeholder="Laser / gilotyna"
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
          <button
            type="button"
            class="order-details-page__action-card"
            :disabled="!canEditOrder || isOrderLocked || isAssigningMachine || summary.itemsWithoutLaser === 0"
            @click="machineAssignmentDialogVisible = true"
          >
            <Zap :size="18" />
            <strong>Przypisz laser seryjnie</strong>
          </button>
          <button
            type="button"
            class="order-details-page__action-card"
            @click="cuttingPalletsVisible = true"
          >
            <Scissors :size="18" />
            <strong>Palety cięcia</strong>
          </button>
          <button
            type="button"
            class="order-details-page__action-card"
            :disabled="isDownloadingProductFilesArchive"
            @click="downloadProductFilesArchive"
          >
            <Download :size="18" />
            <strong>{{
              isDownloadingProductFilesArchive
                ? 'Przygotowuję pliki...'
                : 'Pobierz wszystkie pliki produktów'
            }}</strong>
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
            :disabled="isLoadingDuplicates"
            @click="markDuplicateProducts"
          >
            <CopyCheck :size="18" />
            <strong>{{
              isLoadingDuplicates ? 'Sprawdzam duplikaty...' : 'Oznacz duplikaty'
            }}</strong>
          </button>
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
          :can-edit="canEditOrder"
          :disabled="isOrderLocked"
          :items="filteredItems"
          :locked-item-ids="lockedItemIds"
          :machine-options="machineOptions"
          :pallet-options="palletAssignmentOptions"
          :status-options="statusOptions"
          :user-options="userOptions"
          :columns="orderedColumns"
          :table-height="tableHeight"
          :duplicate-product-ids="duplicateProductIds"
          @copy-sku="copySku"
          @edit="openEditDialog"
          @preview-image="openImagePreview"
          @update-assignee="changeItemAssignee"
          @update-laser="changeItemLaser"
          @update-pallet="changeItemPallet"
          @add-pallet="goToPalletsToAdd"
          @show-duplicates="showItemDuplicates"
          @update-status="changeItemStatus"
        />
      </section>
    </template>

    <OrderItemsMachineAssignmentDialog
      v-if="order"
      v-model:visible="machineAssignmentDialogVisible"
      :order-id="order.id"
      :machines="machines"
      :unassigned-count="summary.itemsWithoutLaser"
      :saving="isAssigningMachine"
      @assign="assignMachineToUnassignedItems"
    />

    <OrderItemFormDialog
      v-model:visible="dialogVisible"
      :can-save="canEditOrder && canSaveForm && !isOrderLocked"
      :error="formError"
      :form="form"
      :is-saving="isSaving"
      :machine-options="machineOptions"
      :pallet-options="palletAssignmentOptions"
      :status-options="statusOptions"
      :user-options="userOptions"
      @save="saveItem"
      @add-pallet="goToPalletsToAdd"
    />

    <CuttingPalletsDialog
      v-model:visible="cuttingPalletsVisible"
      :disabled="isOrderLocked || !canEditOrder"
      :order="order"
      @item-updated="updateCuttingPalletItem"
    />

    <TableColumnSettingsDialog
      v-model:visible="tableColumnsDialogVisible"
      v-model:column-order="columnOrder"
      v-model:visible-column-keys="visibleColumnKeys"
      v-model:table-height="tableHeight"
      :columns="orderItemsTableColumns"
      :table-height-settings="tableHeightSettings"
    />

    <OrderItemDuplicatesDialog
      v-model:visible="duplicateDialogVisible"
      :product="
        selectedDuplicateItem
          ? selectedDuplicateItem.product
          : null
      "
      :current-order="selectedCurrentOrderDuplicate"
      :duplicates="selectedItemDuplicates"
    />

    <AppImagePreviewDialog
      v-model:visible="imagePreviewVisible"
      :image-url="imagePreviewUrl"
      :title="imagePreviewTitle"
    />

    <BlockingActionDialog
      v-model:visible="readyForWarehouseDialogVisible"
      v-model:confirmed="readyForWarehouseConfirmed"
      eyebrow="Uwaga: to zgłosi zamówienie na magazyn"
      title="Zamówienie zostanie przekazane do magazynu"
      confirm-label="Zgłoś do magazynu"
      :confirmation-label="
        !canUsePallets || order?.sourceWarehouseOrderNoContainers
          ? 'Potwierdzam, że wszystkie pozycje są skończone.'
          : 'Potwierdzam, że wszystkie pozycje są skończone, przypisane do palet, a palety są zgłoszone do odbioru.'
      "
      :warnings="[
        'Po zatwierdzeniu zamówienie przejdzie w status wysłany na magazyn.',
        'Backend odrzuci zgłoszenie, jeśli jakakolwiek pozycja nie ma terminalnego statusu.',
        ...(!canUsePallets ? [] : order?.sourceWarehouseOrderNoContainers
          ? ['Brakujące przypisania zostaną automatycznie uzupełnione pierwszą paletą działu.']
          : [
              'Backend odrzuci zgłoszenie, jeśli produkt nie ma palety albo paleta nie jest zgłoszona do odbioru.',
            ]),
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
            Zostało już zgłoszone na magazyn albo jest archiwalne. Nadal możesz sprawdzić jego dane,
            ale nie możesz zmieniać pozycji, palet ani parametrów.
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
  min-width: 0;
  display: grid;
  gap: 16px;
}

.order-details-page__table-wrap,
.order-details-page__workbench,
.order-details-page__meta {
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--app-surface);
  box-shadow: 0 14px 36px color-mix(in srgb, var(--color-primary-900) 7%, transparent);
}

.order-details-page__table-head div:last-child {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.order-details-page__meta span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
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
  background: var(--app-bg);
  overflow-x: auto;
}

.order-details-page__segments button {
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 900;
  white-space: nowrap;
}

.order-details-page__segments button:hover,
.order-details-page__segments button.is-active {
  border-color: color-mix(in srgb, var(--color-primary-900) 18%, transparent);
  background: var(--app-surface);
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
  background: var(--app-surface);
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
  border-color: color-mix(in srgb, var(--color-primary-900) 20%, transparent);
  background: var(--app-primary-bg);
}

.order-details-page__action-card:disabled {
  cursor: not-allowed;
  opacity: var(--app-opacity-disabled);
}

.order-details-page__action-card.is-success svg {
  color: var(--app-success);
}

.order-details-page__table-wrap {
  min-width: 0;
  overflow-x: auto;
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
  background: var(--app-surface);
  color: var(--app-text);
}

.order-details-page__locked-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  background: var(--app-primary-bg);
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
