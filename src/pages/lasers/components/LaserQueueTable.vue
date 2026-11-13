<script setup lang="ts">
import { CalendarClock, Clock3, Copy, Download, FileCode2, FileUp } from '@lucide/vue'
import { ref } from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { getDepartmentBadgeStyle } from '@/utils/styles/departmentColor'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { saveDownloadedFile } from '@/api/files/download'
import { useImageAvailability, type ImagePreviewInput } from '@/composables/media/useImagePreview'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { LaserQueueItem } from '@/types/lasers/responses/lasers.response.types'
import type { LaserOrderGroup } from '@/types/lasers/views/lasers.view.types'
import moment, { formatLocalizedDate } from '@/utils/date/formatDate'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import { getInitial } from '@/utils/formatting/stringUtils'
import AppImage from '@/components/common/AppImage.vue'
import { getProductName } from '../laserUtils'

defineProps<{
  groups: LaserOrderGroup[]
  visibleCount: number
  isLoading: boolean
}>()

const emit = defineEmits<{
  copySku: [item: LaserQueueItem]
  previewImage: [preview: ImagePreviewInput]
  uploadDxf: [item: LaserQueueItem]
  openOrder: [item: LaserQueueItem]
}>()
const { isImageAvailable, markImageAsFailed } = useImageAvailability()
const toast = useAppToast()
const downloadingProductId = ref<number | null>(null)

function getItemKey(item: LaserQueueItem): string {
  return `${item.source}:${item.id}`
}

function hasProductFiles(item: LaserQueueItem): boolean {
  const { product } = item
  if (!product.id) return false

  return Boolean(
    product.dxfFiles.length
    || product.manufacturingFiles.length
    || product.productionElements.some((element) => element.dxfFilePath),
  )
}

async function downloadProductFiles(item: LaserQueueItem): Promise<void> {
  const productId = item.product.id
  if (!productId || downloadingProductId.value !== null) return

  downloadingProductId.value = productId
  try {
    const archive = await productsApiClient.downloadFilesArchive(productId)
    if (!archive) {
      toast.warning('Brak plików produktu', 'Produkt nie ma dostępnych plików do pobrania.')
      return
    }

    saveDownloadedFile(archive)
  } finally {
    downloadingProductId.value = null
  }
}

function getProductionElementDxfUrl(filePath: string | null): string | undefined {
  return resolveBackendAssetUrl(filePath)
}

function getDepartmentBadgeLabel(item: LaserQueueItem): string {
  return getInitial(item.department.shortcut || item.department.name)
}

function getDueDateTone(date: string | null): 'ok' | 'warning' | 'danger' | null {
  if (!date) {
    return null
  }

  const days = moment(date).startOf('day').diff(moment().startOf('day'), 'days')

  if (days < 2) {
    return 'danger'
  }

  if (days < 5) {
    return 'warning'
  }

  return 'ok'
}

function getImagePath(item: LaserQueueItem): string | null {
  return item.product.thumbnailPath || item.product.imagePath || null
}

function hasItemImage(item: LaserQueueItem): boolean {
  return isImageAvailable(getImagePath(item))
}
</script>

<template>
  <section class="laser-queue-panel" data-tour="laser-queue">
    <header class="laser-section-header">
      <div>
        <Clock3 :size="18" />
        <strong>Kolejka</strong>
      </div>
      <small>{{ visibleCount }} pozycji</small>
    </header>

    <div v-if="isLoading" class="laser-loading laser-loading--compact">
      <ProgressSpinner :stroke-width="4" aria-label="Ładowanie kolejki" />
    </div>

    <Message v-else-if="!visibleCount" severity="success">
      Brak pozycji dla wybranego lasera i filtrów.
    </Message>

    <article v-for="group in groups" v-else :key="group.key" class="laser-order">
      <header class="laser-order__header">
        <div>
          <h2>{{ group.label }}</h2>
          <span v-if="group.meta" class="laser-order__meta">{{ group.meta }}</span>
        </div>

        <div class="laser-order__stats">
          <Tag :value="`${group.items.length} poz.`" severity="secondary" />
          <span
            v-if="group.dateTo"
            class="laser-order__date"
            :class="`is-${getDueDateTone(group.dateTo)}`"
          >
            <CalendarClock :size="15" />
            {{ formatLocalizedDate(group.dateTo, 'DD MMM YYYY') }}
          </span>
        </div>
      </header>

      <div class="laser-order__items">
        <div v-for="item in group.items" :key="getItemKey(item)" class="laser-item">
          <button
            type="button"
            class="laser-item__image"
            :disabled="!hasItemImage(item)"
            :title="hasItemImage(item) ? 'Otwórz zdjęcie' : 'Brak zdjęcia'"
            @click="emit('previewImage', {
              imagePath: item.product.imagePath,
              thumbnailPath: item.product.thumbnailPath,
              title: getProductName(item),
            })"
          >
            <AppImage
              :thumbnail-path="item.product.thumbnailPath"
              :image-path="item.product.imagePath"
              :alt="getProductName(item)"
              @error="markImageAsFailed"
            />
          </button>

          <div class="laser-item__main">
            <button type="button" @click="emit('openOrder', item)">
              {{ getProductName(item) }}
            </button>
            <span>{{ item.product.manualDimensions || 'Brak wymiaru' }}</span>
          </div>

          <div class="laser-item__meta laser-item__meta--department">
            <span>Dział</span>
            <Tag
              class="laser-item__department-tag"
              :value="getDepartmentBadgeLabel(item)"
              :style="getDepartmentBadgeStyle(item.department.color)"
            />
          </div>

          <div class="laser-item__meta laser-item__meta--sku">
            <span>SKU</span>
            <button
              type="button"
              class="laser-item__sku"
              :disabled="!item.product.skuCode"
              @click="emit('copySku', item)"
            >
              <Copy :size="14" />
              {{ item.product.skuCode || '-' }}
            </button>
          </div>

          <div class="laser-item__meta laser-item__meta--dxf">
            <span>DXF</span>
            <Button
              v-if="hasProductFiles(item)"
              type="button"
              text
              class="laser-item__file"
              :loading="downloadingProductId === item.product.id"
              title="Pobierz pliki produktu"
              @click="downloadProductFiles(item)"
            >
              <template #icon><Download :size="15" /></template>
              Pobierz pliki
            </Button>
            <Button
              v-else
              type="button"
              label="Uzupełnij"
              severity="warn"
              size="small"
              outlined
              @click="emit('uploadDxf', item)"
            >
              <template #icon>
                <FileUp :size="14" />
              </template>
            </Button>
          </div>

          <section v-if="item.product.productionElements.length" class="laser-item__production-elements">
            <strong>Elementy zależne do wycięcia</strong>
            <div class="laser-item__production-elements-list">
              <div v-for="element in item.product.productionElements" :key="element.id">
                <span>{{ element.name }}</span>
                <b>{{ element.quantityPerProduct }} szt. / produkt</b>
                <a
                  v-if="getProductionElementDxfUrl(element.dxfFilePath)"
                  :href="getProductionElementDxfUrl(element.dxfFilePath)"
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileCode2 :size="14" />
                  Otwórz DXF
                </a>
                <em v-else>Brak DXF</em>
              </div>
            </div>
          </section>
        </div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.laser-queue-panel {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 78%, transparent);
  box-shadow: var(--app-shadow-md);
}

.laser-section-header,
.laser-section-header div,
.laser-order__header,
.laser-order__stats {
  display: flex;
  align-items: center;
}

.laser-section-header {
  justify-content: space-between;
  gap: 12px;
}

.laser-section-header div {
  gap: 8px;
  color: var(--app-text);
}

.laser-section-header strong {
  font-size: 1rem;
  font-weight: 950;
}

.laser-section-header small {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 800;
}

.laser-loading {
  min-height: 180px;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 74%, transparent);
}

.laser-order {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
}

.laser-order__header {
  justify-content: space-between;
  gap: 16px;
  padding: 13px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
  background: linear-gradient(135deg, var(--color-neutral-50), color-mix(in srgb, var(--color-white) 80%, transparent));
}

.laser-order__header h2 {
  margin: 0;
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.laser-order__meta {
  display: block;
  margin-top: 2px;
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
}

.laser-order__stats {
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.laser-order__date {
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 9px;
  border-radius: var(--app-radius-pill);
  background: rgba(16, 185, 129, 0.1);
  color: #047857;
  font-size: 0.78rem;
  font-weight: 850;
  line-height: 1;
  white-space: nowrap;
}

.laser-order__date svg {
  display: block;
  flex: 0 0 auto;
}

.laser-order__date.is-warning {
  background: rgba(245, 158, 11, 0.13);
  color: var(--app-warning);
}

.laser-order__date.is-danger {
  background: color-mix(in srgb, var(--color-danger-500) 12%, transparent);
  color: var(--app-danger);
}

.laser-order__items {
  display: grid;
}

.laser-item {
  display: grid;
  grid-template-columns: 64px minmax(300px, 1fr) minmax(110px, 0.25fr) minmax(120px, 0.34fr) minmax(
      98px,
      0.22fr
    );
  align-items: center;
  column-gap: 12px;
  row-gap: 10px;
  padding: 13px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 12%, transparent);
}

.laser-item:last-child {
  border-bottom: 0;
}

.laser-item__image {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 22%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  cursor: pointer;
}

.laser-item__image:disabled {
  cursor: default;
}

.laser-item__image :deep(img),
.laser-item__image :deep(.app-image__placeholder) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.laser-item__main,
.laser-item__meta {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.laser-item__main {
  padding-right: 24px;
}

.laser-item__main button {
  width: fit-content;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--app-text);
  cursor: pointer;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 950;
  line-height: 1.32;
  overflow-wrap: anywhere;
  text-align: left;
  transition:
    color 0.18s ease,
    text-decoration-color 0.18s ease;
}

.laser-item__main button:hover {
  color: var(--app-primary);
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
}

.laser-item__main span,
.laser-item__meta > span {
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
}

.laser-item__meta--department {
  margin-left: 18px;
}

.laser-item__meta--dxf {
  margin-left: -8px;
}

.laser-item__sku,
.laser-item__file {
  min-height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: fit-content;
  max-width: 100%;
  padding: 0 9px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 20%, transparent);
  border-radius: var(--app-radius-sm);
  background: var(--color-neutral-50);
  color: var(--app-text);
  font-size: 0.8rem;
  font-weight: 850;
  text-decoration: none;
}

.laser-item__sku {
  cursor: pointer;
}

.laser-item__sku:disabled {
  color: var(--app-text-muted);
  cursor: default;
}

.laser-item__file {
  color: var(--app-primary);
}

.laser-item__department-tag {
  width: fit-content;
  min-width: 34px;
  justify-content: center;
  border: 1px solid;
  font-size: 0.8rem;
  font-weight: 950;
  line-height: 1;
}

.laser-item__production-elements {
  grid-column: 2 / -1;
  display: grid;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 17%, transparent);
  border-radius: var(--app-radius-md);
  background: rgba(248, 250, 252, 0.88);
}

.laser-item__production-elements > strong {
  color: var(--app-text);
  font-size: 0.78rem;
  font-weight: 900;
  text-transform: uppercase;
}

.laser-item__production-elements-list {
  display: grid;
  gap: 6px;
}

.laser-item__production-elements-list > div {
  display: grid;
  grid-template-columns: minmax(150px, 1fr) auto minmax(120px, auto);
  align-items: center;
  gap: 12px;
  color: var(--app-text);
  font-size: 0.82rem;
}

.laser-item__production-elements-list b,
.laser-item__production-elements-list em {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-style: normal;
  font-weight: 750;
}

.laser-item__production-elements-list a {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
  color: var(--app-primary);
  font-size: 0.78rem;
  font-weight: 800;
  overflow-wrap: anywhere;
}

@media (max-width: 1280px) {
  .laser-item {
    grid-template-columns: 64px minmax(240px, 1fr) minmax(96px, 0.32fr) minmax(
        112px,
        0.36fr
      ) minmax(98px, 0.28fr);
  }

  .laser-item__main {
    padding-right: 14px;
  }
}

@media (max-width: 760px) {
  .laser-item {
    grid-template-columns: 58px minmax(0, 1fr);
  }

  .laser-item__main {
    padding-right: 0;
  }

  .laser-item__meta--department,
  .laser-item__meta--dxf {
    margin-left: 0;
  }

  .laser-item__meta {
    grid-column: 1 / -1;
  }

  .laser-item__production-elements {
    grid-column: 1 / -1;
  }

  .laser-item__production-elements-list > div {
    grid-template-columns: 1fr;
    gap: 3px;
  }

  .laser-item__production-elements-list a {
    justify-content: flex-start;
  }

  .laser-order__header {
    align-items: flex-start;
    flex-direction: column;
  }

  .laser-order__stats {
    justify-content: flex-start;
  }
}
</style>
