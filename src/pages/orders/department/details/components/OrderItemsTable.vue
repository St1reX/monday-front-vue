<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { MessageCircleWarning, Pencil } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable, { type DataTableSortEvent } from 'primevue/datatable'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import AppImage from '@/components/common/AppImage.vue'
import { useImageAvailability, type ImagePreviewInput } from '@/composables/media/useImagePreview'
import type { TableColumnDefinition } from '@/composables/ui/tables/useTableColumns'
import type { OrderItem } from '@/types/orders/responses/orders.response.types'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import { useOrderItemsVirtualScroll } from '../composables/useOrderItemsVirtualScroll'
import {
  addPalletOptionValue,
  type PalletOptionValue,
} from '../composables/useOrderDetailsItems'

type Option<TValue> = {
  label: string
  value: TValue
  locked?: boolean
}

const props = defineProps<{
  canEdit: boolean
  disabled?: boolean
  lockedItemIds?: ReadonlySet<number>
  items: OrderItem[]
  machineOptions: Array<Option<number | null>>
  palletOptions: Array<Option<PalletOptionValue>>
  statusOptions: Array<Option<string | null> & { isCutStatus: boolean }>
  userOptions: Array<Option<number | null>>
  columns: TableColumnDefinition[]
  tableHeight: number
  duplicateProductIds?: ReadonlySet<number>
}>()

const emit = defineEmits<{
  copySku: [skuCode: string]
  edit: [item: OrderItem]
  previewImage: [preview: ImagePreviewInput]
  updateStatus: [item: OrderItem, status: string | null]
  updateLaser: [item: OrderItem, laserId: number | null]
  updatePallet: [item: OrderItem, palletId: number | null]
  addPallet: []
  updateAssignee: [item: OrderItem, userId: number | null]
  showDuplicates: [item: OrderItem]
}>()

const tableRenderKey = computed(() => [
  props.items.map((item) => item.id).join('-'),
  props.columns.map((column) => column.key).join('-'),
].join(':'))
const machineAssignmentOptions = computed(() =>
  props.machineOptions.map((option) => option.value === null ? { ...option, label: 'Ustaw maszynę' } : option),
)
const sortOrder = ref<1 | -1 | 0>(0)
const sortedItems = computed(() => sortOrder.value
  ? [...props.items].sort((first, second) => (first.quantity - second.quantity) * sortOrder.value)
  : props.items,
)
const { visibleItems, tablePassThrough, scrollToTop } = useOrderItemsVirtualScroll(
  sortedItems,
  toRef(props, 'tableHeight'),
)

function sortItems(event: DataTableSortEvent): void {
  sortOrder.value = event.sortOrder ?? 0
  scrollToTop()
}

const { isImageAvailable, markImageAsFailed } = useImageAvailability()
const tableColumnWidths: Record<string, number> = {
  product: 320,
  dimensions: 150,
  image: 86,
  quantity: 82,
  status: 170,
  laser: 170,
  assignee: 170,
  pallet: 170,
  notes: 108,
  actions: 76,
}
const tableMinimumWidth = computed(() =>
  props.columns.reduce((width, column) => width + (tableColumnWidths[column.key] ?? 0), 0),
)

function getRowStyle(item: OrderItem): Record<string, string> {
  if (props.lockedItemIds?.has(item.id)) {
    return {
      background:
        'linear-gradient(90deg, rgba(245, 158, 11, 0.52) 0, rgba(245, 158, 11, 0.52) 5px, rgba(255, 247, 237, 0.96) 5px, rgba(255, 247, 237, 0.96) 100%)',
    }
  }

  if (!item.status?.color) {
    return {
      background: 'linear-gradient(90deg, rgba(220, 38, 38, 0.72) 0, rgba(220, 38, 38, 0.72) 7px, rgba(254, 226, 226, 0.9) 7px, rgba(254, 226, 226, 0.9) 100%)',
    }
  }

  return {
    background: `linear-gradient(90deg, ${item.status.color}c2 0, ${item.status.color}c2 7px, ${item.status.color}42 7px, ${item.status.color}42 100%)`,
  }
}

function isItemLocked(item: OrderItem): boolean {
  return Boolean(!props.canEdit || props.disabled || props.lockedItemIds?.has(item.id))
}

function getPalletOptions(item: OrderItem): Array<Option<PalletOptionValue>> {
  return props.palletOptions.filter((option) => !option.locked || option.value === item.palletId)
}

function isPalletLocked(item: OrderItem): boolean {
  return Boolean(props.palletOptions.find((option) => option.value === item.palletId)?.locked)
}

function getImagePath(item: OrderItem): string | null {
  return item.product.thumbnailPath || item.product.imagePath || null
}

function hasItemImage(item: OrderItem): boolean {
  return isImageAvailable(getImagePath(item))
}

function hasDuplicates(item: OrderItem): boolean {
  return Boolean(props.duplicateProductIds?.has(item.productId))
}

function updatePallet(item: OrderItem, value: PalletOptionValue): void {
  if (value === addPalletOptionValue) {
    emit('addPallet')
    return
  }

  emit('updatePallet', item, value)
}

</script>

<template>
  <DataTable
    :key="tableRenderKey"
    class="order-items-table"
    :value="visibleItems"
    lazy
    :total-records="items.length"
    :sort-field="sortOrder ? 'quantity' : undefined"
    :sort-order="sortOrder"
    :pt="tablePassThrough"
    data-key="id"
    removable-sort
    scrollable
    :scroll-height="`${tableHeight}px`"
    :row-style="getRowStyle"
    :table-style="{ minWidth: `${tableMinimumWidth}px` }"
    @sort="sortItems"
  >
    <template v-for="column in columns" :key="column.key">
    <Column v-if="column.key === 'product'" header="Nazwa" style="width: 50%; min-width: 320px">
      <template #body="{ data: item }">
        <div class="order-items-table__product">
          <strong>{{ item.product.model }}</strong>
          <div class="order-items-table__product-meta">
            <button
              type="button"
              class="order-items-table__sku"
              title="Kliknij, aby skopiować SKU"
              @click="emit('copySku', item.product.skuCode)"
            >
              {{ item.product.skuCode }}
            </button>
            <button
              v-if="hasDuplicates(item)"
              type="button"
              class="order-items-table__duplicate-badge"
              title="Pokaż wystąpienia produktu w innych zamówieniach"
              @click="emit('showDuplicates', item)"
            >
              Duplikat
            </button>
          </div>
        </div>
      </template>
    </Column>

    <Column v-else-if="column.key === 'dimensions'" header="Wymiar" style="width: 150px; min-width: 150px">
      <template #body="{ data: item }">
        <span class="order-items-table__dimensions">{{ item.product.manualDimensions || '-' }}</span>
      </template>
    </Column>

    <Column v-else-if="column.key === 'image'" header="Zdjęcie" style="width: 96px; min-width: 96px">
      <template #body="{ data: item }">
        <button
          type="button"
          class="order-items-table__image-button"
          :disabled="!hasItemImage(item)"
          :title="hasItemImage(item) ? 'Otwórz zdjęcie' : 'Brak zdjęcia'"
          @click="emit('previewImage', {
            imagePath: item.product.imagePath,
            thumbnailPath: item.product.thumbnailPath,
            title: item.product.model,
          })"
        >
          <AppImage
            class="order-items-table__image"
            :thumbnail-path="item.product.thumbnailPath"
            :image-path="item.product.imagePath"
            :alt="`Zdjęcie produktu ${item.product.model}`"
            fit="contain"
            @error="markImageAsFailed"
          />
        </button>
      </template>
    </Column>

    <Column v-else-if="column.key === 'quantity'" field="quantity" header="Ilość" sortable>
      <template #body="{ data: item }">
        <strong class="order-items-table__quantity">{{ item.quantity }}</strong>
      </template>
    </Column>

    <Column v-else-if="column.key === 'status'" header="Status">
      <template #body="{ data: item }">
        <Select
          :model-value="item.status?.code"
          :options="statusOptions"
          :option-disabled="(option) => option.isCutStatus && !item.laserId"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          :disabled="isItemLocked(item)"
          @update:model-value="emit('updateStatus', item, $event)"
        >
          <template #value>
          <Tag
            :value="item.status?.label ?? 'Brak statusu'"
            :severity="item.status ? undefined : 'danger'"
            :style="getStatusStyle(item.status)"
          />
          </template>
          <template #option="{ option }">
            <span>{{ option.label }}<small v-if="option.isCutStatus && !item.laserId"> — najpierw przypisz maszynę</small></span>
          </template>
        </Select>
      </template>
    </Column>

    <Column v-else-if="column.key === 'laser'" header="Laser / gilotyna">
      <template #body="{ data: item }">
        <Select
          :model-value="item.laserId"
          :options="machineAssignmentOptions"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          :class="{ 'laser-select--unassigned': !item.laserId }"
          :disabled="isItemLocked(item)"
          @update:model-value="emit('updateLaser', item, $event)"
        />
      </template>
    </Column>

    <Column v-else-if="column.key === 'assignee'" header="Osoba">
      <template #body="{ data: item }">
        <Select
          :model-value="item.assignedToId ?? item.product.assignedToId"
          :options="userOptions"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          :disabled="isItemLocked(item)"
          @update:model-value="emit('updateAssignee', item, $event)"
        />
      </template>
    </Column>

    <Column v-else-if="column.key === 'pallet'" header="Paleta">
      <template #body="{ data: item }">
        <Select
          :model-value="item.palletId"
          :options="getPalletOptions(item)"
          option-label="label"
          option-value="value"
          class="order-items-table__select"
          :disabled="isItemLocked(item) || isPalletLocked(item)"
          @update:model-value="updatePallet(item, $event)"
        />
      </template>
    </Column>

    <Column v-else-if="column.key === 'notes'" header="Uwagi" style="width: 108px; min-width: 108px; max-width: 108px">
      <template #body="{ data: item }">
        <span class="order-items-table__notes">{{ item.notes || '-' }}</span>
      </template>
    </Column>

    <Column v-else-if="column.key === 'actions'" header="Akcje">
      <template #body="{ data: item }">
        <div
          class="order-items-table__actions"
          :data-tour="item.id === props.items[0]?.id ? 'order-details-edit' : undefined"
        >
          <Button v-if="canEdit" type="button" text rounded title="Edytuj" aria-label="Edytuj" :disabled="isItemLocked(item)" @click="emit('edit', item)">
            <Pencil :size="16" />
          </Button>
        </div>
      </template>
    </Column>
    </template>

    <template #empty>
      <div class="order-items-table__empty">
        <MessageCircleWarning :size="36" />
        <strong>Brak pozycji</strong>
        <span>Filtry nie zwróciły żadnych produktów.</span>
      </div>
    </template>
  </DataTable>
</template>

<style scoped>
.order-items-table {
  width: 100%;
}

.order-items-table :deep(.p-datatable-table-container) {
  min-height: 280px;
  overflow-x: auto;
}

.order-items-table :deep(.p-datatable-tbody::before),
.order-items-table :deep(.p-datatable-tbody::after) {
  content: '';
  display: table-row;
}

.order-items-table :deep(.p-datatable-tbody::before) {
  height: var(--virtual-padding-top, 0px);
}

.order-items-table :deep(.p-datatable-tbody::after) {
  height: var(--virtual-padding-bottom, 0px);
}

.order-items-table :deep(.p-datatable-header-cell) {
  padding: 9px 10px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-bg);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-items-table :deep(.p-datatable-tbody > tr > td) {
  height: 54px;
  padding: 5px 10px;
  border-bottom: 1px solid var(--color-neutral-100);
  background: transparent;
  vertical-align: middle;
}

.order-items-table :deep(.p-datatable-tbody > tr:hover > td) {
  background-color: transparent;
}

.order-items-table__product {
  min-width: 0;
  display: grid;
  gap: 2px;
  padding-left: 8px;
  border-left: 3px solid transparent;
}

.order-items-table__product-meta {
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.order-items-table__notes,
.order-items-table__dimensions {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-items-table__product strong {
  color: var(--app-text);
  font-size: 0.88rem;
  font-weight: 900;
  line-height: 1.25;
  overflow-wrap: anywhere;
  white-space: normal;
}

.order-items-table__notes,
.order-items-table__dimensions {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.order-items-table__sku {
  width: max-content;
  max-width: 100%;
  overflow: hidden;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 850;
  line-height: 1.25;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-items-table__sku:hover,
.order-items-table__sku:focus-visible {
  color: var(--app-primary);
  text-decoration: underline;
  text-decoration-style: dashed;
  text-underline-offset: 3px;
}

.order-items-table__duplicate-badge {
  flex: 0 0 auto;
  padding: 3px 6px;
  border: 1px solid #fbbf24;
  border-radius: var(--app-radius-pill);
  background: #fef3c7;
  color: #92400e;
  cursor: pointer;
  font: inherit;
  font-size: 0.66rem;
  font-weight: 900;
  line-height: 1;
  text-transform: uppercase;
}

.order-items-table__duplicate-badge:hover,
.order-items-table__duplicate-badge:focus-visible {
  border-color: #f59e0b;
  background: #fde68a;
}

.order-items-table__duplicate-badge:focus-visible {
  outline: 2px solid var(--app-primary);
  outline-offset: 2px;
}

.order-items-table__sku:focus-visible {
  outline: 2px solid var(--app-primary);
  outline-offset: 3px;
  border-radius: 2px;
}

.order-items-table__dimensions {
  display: block;
  max-width: 140px;
  font-size: 0.86rem;
  overflow: visible;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}

.order-items-table__quantity {
  color: var(--app-primary);
  font-size: 0.92rem;
}

.order-items-table__image {
  width: 65px;
  height: 45px;
  border-radius: var(--app-radius-sm);
}

.order-items-table__image.app-image__placeholder {
  border: 1px dashed var(--app-border);
}

.order-items-table__image-button {
  padding: 0;
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  cursor: pointer;
}

.order-items-table__image-button:not(:disabled):hover .order-items-table__image {
  outline: 1px solid var(--app-primary);
}

.order-items-table__image-button:not(:disabled):focus-visible .order-items-table__image {
  outline: 1px solid var(--app-primary);
}

.order-items-table__image-button:disabled {
  cursor: not-allowed;
}

.order-items-table__select {
  height: 40px;
  width: 150px;
}

.order-items-table__select :deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0.35rem;
  padding-bottom: 0.35rem;
}

.order-items-table__notes {
  display: block;
  max-width: 100%;
}

.order-items-table__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.order-items-table__empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  color: var(--app-text-muted);
  text-align: center;
}

.order-items-table__empty strong {
  color: var(--app-text);
}
</style>
