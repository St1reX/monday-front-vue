<script setup lang="ts">
import { computed, ref } from 'vue'
import { Archive, Download, FileUp, Info, Pencil } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { productsApiClient } from '@/api/products/ProductsApiClient'
import { saveDownloadedFile } from '@/api/files/download'
import { useImageAvailability, type ImagePreviewInput } from '@/composables/media/useImagePreview'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { TableColumnDefinition } from '@/composables/ui/tables/useTableColumns'
import type { Product, ProductAssignee } from '@/types/products/responses/products.response.types'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import AppImage from '@/components/common/AppImage.vue'

const props = defineProps<{
  shortages: Shortage[]
  statuses: StatusResponse[]
  laserOptions: Array<{ label: string; value: number }>
  productsById: Map<number, Product>
  assignees: ProductAssignee[]
  canEditShortages: boolean
  canEditAssignments: boolean
  highlightedShortageId: number | null
  lockedShortageIds?: ReadonlySet<number>
  uploadingDxfShortageId: number | null
  columns: TableColumnDefinition[]
}>()

const emit = defineEmits<{
  archive: [shortage: Shortage]
  copySku: [skuCode: string]
  edit: [shortage: Shortage]
  details: [shortage: Shortage]
  openImage: [preview: ImagePreviewInput]
  status: [shortage: Shortage, status: string]
  assignment: [shortage: Shortage, assignedToId: number | null]
  laser: [shortage: Shortage, laserId: number | null]
  uploadDxf: [shortage: Shortage]
}>()

const statusOptions = computed(() =>
  props.statuses.map((status) => ({
    label: status.label,
    value: status.code,
    isCutStatus: status.isCutStatus,
  })),
)
const assigneeOptions = computed(() => [
  { label: 'Bez opiekuna', value: null },
  ...(props.assignees ?? []).map((assignee) => ({ label: assignee.username, value: assignee.id })),
])
const laserAssignmentOptions = computed(() => [
  { label: 'Ustaw laser', value: null },
  ...props.laserOptions,
])
const tableRenderKey = computed(() => props.columns.map((column) => column.key).join('-'))
const { isImageAvailable, markImageAsFailed } = useImageAvailability()
const toast = useAppToast()
const downloadingProductId = ref<number | null>(null)

function getShortageName(shortage: Shortage): string {
  return shortage.product?.model || shortage.productName || 'Brak ręczny'
}

function getShortageSku(shortage: Shortage): string | null {
  return shortage.product?.skuCode || shortage.skuCode || null
}

function getShortageAssigneeId(shortage: Shortage): number | null {
  return shortage.assignedTo?.id ?? shortage.product?.assignedToId ?? null
}

function getShortageAssigneeName(shortage: Shortage): string | null {
  return shortage.assignedTo?.username ?? shortage.product?.assignedTo?.username ?? null
}

function getShortageDimension(shortage: Shortage): string | null {
  return shortage.product?.manualDimensions || shortage.dimension
}

function getProduct(shortage: Shortage): Product | null {
  return shortage.productId ? (props.productsById.get(shortage.productId) ?? null) : null
}

function getImagePath(shortage: Shortage): string | null {
  return (
    shortage.imagePath || shortage.product?.thumbnailPath || shortage.product?.imagePath || null
  )
}

function hasShortageImage(shortage: Shortage): boolean {
  return isImageAvailable(getImagePath(shortage))
}

function hasProductFiles(shortage: Shortage): boolean {
  const product = getProduct(shortage)

  return Boolean(
    product &&
    (product.dxfFiles.length ||
      product.manufacturingFiles.length ||
      product.productionElements.some((element) => element.dxfFilePath)),
  )
}

async function downloadProductFiles(shortage: Shortage): Promise<void> {
  const product = getProduct(shortage)
  if (!product || downloadingProductId.value !== null) return

  downloadingProductId.value = product.id
  try {
    const archive = await productsApiClient.downloadFilesArchive(product.id)
    if (!archive) {
      toast.warning('Brak plików produktu', 'Produkt nie ma dostępnych plików do pobrania.')
      return
    }

    saveDownloadedFile(archive)
  } finally {
    downloadingProductId.value = null
  }
}

function getStatusGroupCount(statusCode: string): number {
  return props.shortages.filter((shortage) => shortage.status.code === statusCode).length
}

function getStatusGroupQuantity(statusCode: string): number {
  return props.shortages
    .filter((shortage) => shortage.status.code === statusCode)
    .reduce((sum, shortage) => sum + shortage.quantity, 0)
}

function getRowStyle(shortage: Shortage): Record<string, string> {
  if (!props.lockedShortageIds?.has(shortage.id)) return {}

  return {
    background:
      'linear-gradient(90deg, rgba(245, 158, 11, 0.52) 0, rgba(245, 158, 11, 0.52) 5px, rgba(255, 247, 237, 0.96) 5px, rgba(255, 247, 237, 0.96) 100%)',
  }
}

function getRowClass(shortage: Shortage): string {
  return shortage.id === props.highlightedShortageId ? 'shortages-table__highlighted-row' : ''
}

function isShortageLocked(shortage: Shortage): boolean {
  return Boolean(props.lockedShortageIds?.has(shortage.id))
}
</script>

<template>
  <DataTable
    :key="tableRenderKey"
    class="shortages-table"
    :value="shortages"
    data-key="id"
    row-hover
    row-group-mode="subheader"
    group-rows-by="status.code"
    :row-style="getRowStyle"
    :row-class="getRowClass"
  >
    <Column field="status.code" hidden />

    <template #groupheader="{ data: shortage }">
      <div class="shortages-table__status-group" :style="getStatusStyle(shortage.status)">
        <strong>{{ shortage.status.label }}</strong>
        <span>{{ getStatusGroupCount(shortage.status.code) }} pozycji</span>
        <span>{{ getStatusGroupQuantity(shortage.status.code) }} szt.</span>
      </div>
    </template>

    <template v-for="column in columns" :key="column.key">
      <Column v-if="column.key === 'product'" header="Produkt">
        <template #body="{ data: shortage }">
          <div
            class="shortages-table__product"
            :data-tour="shortage.id === props.shortages[0]?.id ? 'shortages-first-row' : undefined"
          >
            <div>
              <strong>{{ getShortageName(shortage) }}</strong>
              <div class="shortages-table__product-meta">
                <button
                  v-if="getShortageSku(shortage)"
                  type="button"
                  class="shortages-table__sku"
                  title="Kliknij, aby skopiować SKU"
                  @click="emit('copySku', getShortageSku(shortage) || '')"
                >
                  {{ getShortageSku(shortage) }}
                </button>
                <span v-else>Bez SKU</span>
              </div>
            </div>
          </div>
        </template>
      </Column>

      <Column
        v-else-if="column.key === 'dimensions'"
        header="Wymiar"
        style="width: 150px; min-width: 150px"
      >
        <template #body="{ data: shortage }">
          <span class="shortages-table__dimensions">{{ getShortageDimension(shortage) || '-' }}</span>
        </template>
      </Column>

      <Column
        v-else-if="column.key === 'image'"
        header="Zdjęcie"
        style="width: 85px; min-width: 85px"
      >
        <template #body="{ data: shortage }">
          <button
            class="shortages-table__thumb"
            type="button"
            :disabled="!hasShortageImage(shortage)"
            :title="hasShortageImage(shortage) ? 'Otwórz zdjęcie' : 'Brak zdjęcia'"
            @click="
              emit('openImage', {
                imagePath: shortage.imagePath || shortage.product?.imagePath,
                thumbnailPath: shortage.product?.thumbnailPath,
                title: getShortageName(shortage),
              })
            "
          >
            <AppImage
              :source="shortage.imagePath"
              :thumbnail-path="shortage.product?.thumbnailPath"
              :image-path="shortage.product?.imagePath"
              :alt="getShortageName(shortage)"
              @error="markImageAsFailed"
            />
          </button>
        </template>
      </Column>

      <Column v-else-if="column.key === 'quantity'" header="Ilość">
        <template #body="{ data: shortage }">
          <strong class="shortages-table__quantity">{{ shortage.quantity }}</strong>
        </template>
      </Column>

      <Column v-else-if="column.key === 'status'" header="Status">
        <template #body="{ data: shortage }">
          <Select
            v-if="canEditShortages"
            data-tour="shortages-status"
            :model-value="shortage.status.code"
            :options="statusOptions"
            :option-disabled="(option) => option.isCutStatus && !shortage.laserId"
            option-label="label"
            option-value="value"
            class="shortages-table__status-select"
            :disabled="isShortageLocked(shortage)"
            @update:model-value="emit('status', shortage, $event)"
          >
            <template #option="{ option }">
              <span>{{ option.label }}<small v-if="option.isCutStatus && !shortage.laserId"> — najpierw przypisz laser</small></span>
            </template>
          </Select>
          <Tag v-else :value="shortage.status.label" :style="getStatusStyle(shortage.status)" />
        </template>
      </Column>

      <Column v-else-if="column.key === 'assignee'" header="Osoba odpowiedzialna">
        <template #body="{ data: shortage }">
          <Select
            v-if="shortage.product && canEditAssignments"
            :model-value="getShortageAssigneeId(shortage)"
            :options="assigneeOptions"
            option-label="label"
            option-value="value"
            placeholder="Bez opiekuna"
            class="shortages-table__assignee-select"
            :disabled="isShortageLocked(shortage)"
            @update:model-value="emit('assignment', shortage, $event)"
          />
          <span v-else class="shortages-table__muted">{{
            getShortageAssigneeName(shortage) || '-'
          }}</span>
        </template>
      </Column>

      <Column v-else-if="column.key === 'laser'" header="Laser">
        <template #body="{ data: shortage }">
          <Select
            v-if="canEditShortages"
            :model-value="shortage.laserId"
            :options="laserAssignmentOptions"
            option-label="label"
            option-value="value"
            class="shortages-table__laser-select"
            :class="{ 'laser-select--unassigned': !shortage.laserId }"
            :disabled="isShortageLocked(shortage)"
            @update:model-value="emit('laser', shortage, $event)"
          />
          <span v-else class="shortages-table__muted">{{ shortage.laser?.name ?? 'Bez lasera' }}</span>
        </template>
      </Column>

      <Column v-else-if="column.key === 'dxf'" header="DXF">
        <template #body="{ data: shortage }">
          <Button
            v-if="hasProductFiles(shortage)"
            type="button"
            text
            rounded
            class="shortages-table__dxf"
            :loading="downloadingProductId === getProduct(shortage)?.id"
            title="Pobierz pliki produktu"
            aria-label="Pobierz pliki produktu"
            @click="downloadProductFiles(shortage)"
          >
            <Download :size="17" />
          </Button>
          <Tag v-else value="Brak" severity="secondary" />
        </template>
      </Column>

      <Column
        v-else-if="column.key === 'notes'"
        header="Uwagi"
        style="width: 240px; min-width: 240px; max-width: 240px"
      >
        <template #body="{ data: shortage }">
          <span class="shortages-table__notes">{{ shortage.reason || '-' }}</span>
        </template>
      </Column>

      <Column v-else-if="column.key === 'actions'" header="Akcje">
        <template #body="{ data: shortage }">
          <div class="shortages-table__actions" data-tour="shortages-actions">
            <Button
              type="button"
              text
              rounded
              title="Informacje o braku"
              aria-label="Informacje o braku"
              @click="emit('details', shortage)"
            >
              <Info :size="17" />
            </Button>

            <Button
              v-if="canEditShortages"
              type="button"
              text
              rounded
              title="Edytuj"
              aria-label="Edytuj"
              :disabled="isShortageLocked(shortage)"
              @click="emit('edit', shortage)"
            >
              <Pencil :size="17" />
            </Button>

            <Button
              v-if="canEditShortages"
              type="button"
              text
              rounded
              :title="
                getProduct(shortage)?.dxfFiles.length
                  ? 'Produkt ma już DXF'
                  : 'Wgraj DXF do produktu'
              "
              :aria-label="
                getProduct(shortage)?.dxfFiles.length
                  ? 'Produkt ma już DXF'
                  : 'Wgraj DXF do produktu'
              "
              :disabled="
                isShortageLocked(shortage) ||
                !shortage.productId ||
                Boolean(getProduct(shortage)?.dxfFiles.length)
              "
              :loading="uploadingDxfShortageId === shortage.id"
              @click="emit('uploadDxf', shortage)"
            >
              <FileUp :size="17" />
            </Button>

            <Button
              v-if="canEditShortages"
              type="button"
              text
              rounded
              severity="danger"
              title="Archiwizuj"
              aria-label="Archiwizuj"
              :disabled="isShortageLocked(shortage)"
              @click="emit('archive', shortage)"
            >
              <Archive :size="17" />
            </Button>
          </div>
        </template>
      </Column>
    </template>
  </DataTable>
</template>

<style scoped>
.shortages-table {
  width: 100%;
}

.shortages-table :deep(.p-datatable-header-cell) {
  padding: 9px 10px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-bg);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.shortages-table :deep(.p-datatable-tbody > tr > td) {
  height: 54px;
  padding: 5px 10px;
  border-bottom: 1px solid var(--color-neutral-100);
  background: transparent;
  vertical-align: middle;
}

.shortages-table :deep(.p-datatable-tbody > tr:hover > td) {
  background-color: transparent;
}

.shortages-table :deep(.shortages-table__highlighted-row > td) {
  animation: shortages-table-highlight 2s ease-out;
}

@keyframes shortages-table-highlight {
  0% {
    background: color-mix(in srgb, var(--color-primary-500) 28%, transparent);
  }
  55% {
    background: color-mix(in srgb, var(--color-primary-500) 16%, transparent);
  }
  100% {
    background: transparent;
  }
}

.shortages-table :deep(.p-rowgroup-header td) {
  padding: 8px 10px;
  background: var(--app-surface);
}

.shortages-table__status-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 34px;
  padding: 7px 10px;
  border-left: 4px solid currentColor;
  border-radius: var(--app-radius-md);
  font-size: 0.8rem;
  font-weight: 850;
}

.shortages-table__status-group strong {
  margin-right: auto;
  font-size: 0.84rem;
  font-weight: 950;
  text-transform: uppercase;
}

.shortages-table__product {
  min-width: 220px;
}

.shortages-table__product div {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.shortages-table__product strong {
  color: var(--app-text);
  font-size: 0.98rem;
  font-weight: 950;
  overflow-wrap: break-word;
  white-space: normal;
}

.shortages-table__product span,
.shortages-table__product small,
.shortages-table__muted {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.shortages-table__sku {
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

.shortages-table__sku:hover,
.shortages-table__sku:focus-visible {
  color: var(--app-primary);
  text-decoration: underline;
  text-decoration-style: dashed;
  text-underline-offset: 3px;
}

.shortages-table__sku:focus-visible {
  outline: 2px solid var(--app-primary);
  outline-offset: 3px;
  border-radius: 2px;
}

.shortages-table__dimensions {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
  overflow-wrap: anywhere;
}

.shortages-table__product .shortages-table__product-meta {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px;
}

.shortages-table__thumb {
  width: 65px;
  height: 45px;
  min-height: 45px;
  display: grid;
  box-sizing: border-box;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
}

.shortages-table__thumb:disabled {
  cursor: default;
}

.shortages-table__thumb :deep(img),
.shortages-table__thumb :deep(.app-image__placeholder) {
  width: 65px;
  height: 45px;
  max-width: 65px;
  max-height: 45px;
  display: block;
  border-radius: var(--app-radius-sm);
  object-fit: contain;
}

.shortages-table__thumb :deep(.app-image__placeholder) {
  display: grid;
}

.shortages-table__thumb :deep(.app-image__placeholder) {
  border: 1px dashed var(--app-border);
}

.shortages-table__thumb:not(:disabled):hover :deep(img),
.shortages-table__thumb:not(:disabled):hover :deep(.app-image__placeholder),
.shortages-table__thumb:not(:disabled):focus-visible :deep(img),
.shortages-table__thumb:not(:disabled):focus-visible :deep(.app-image__placeholder) {
  outline: 1px solid var(--app-primary);
}

.shortages-table__quantity {
  display: block;
  color: var(--app-primary);
  font-size: 0.92rem;
  font-weight: 950;
  line-height: 1;
}

.shortages-table__status-select {
  min-width: 160px;
}

.shortages-table__assignee-select,
.shortages-table__laser-select {
  min-width: 170px;
}

.shortages-table__dxf {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  border: 1px solid color-mix(in srgb, var(--color-primary-900) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.shortages-table__actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.shortages-table__notes {
  display: -webkit-box;
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
  line-height: 1.35;
  overflow-wrap: anywhere;
  text-overflow: ellipsis;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}
</style>
