<script setup lang="ts">
import {
  Boxes,
  CheckCircle2,
  Download,
  FileArchive,
  ImageOff,
  Images,
  PackagePlus,
  Pencil,
  Search,
  Trash2,
  UserRoundCheck,
  XCircle,
} from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import ContextMenu from 'primevue/contextmenu'
import DataTable from 'primevue/datatable'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { useAdminProducts } from './composables/useAdminProducts'
import { getDepartmentBadgeStyle } from '@/utils/styles/departmentColor'
import { formatDate } from '@/utils/date/formatDate'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import { useImageAvailability, useImagePreview } from '@/composables/media/useImagePreview'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import AppImage from '@/components/common/AppImage.vue'
import AppImagePreviewDialog from '@/components/common/AppImagePreviewDialog.vue'
import type { Product } from '@/types/products/responses/products.response.types'
import ProductCreateStepperDialog from './components/stepper/ProductCreateStepperDialog.vue'

const {
  assignees,
  containers,
  contextMenu,
  contextMenuItems,
  contextMenuProduct,
  departmentId,
  departmentOptions,
  departments,
  editedProduct,
  isManagingAsset,
  isLoading,
  isSaving,
  confirmDeleteProduct,
  openCreateDialog,
  openEditDialog,
  openContextMenu,
  page,
  pageSize,
  products,
  productsWithAssignee,
  productsWithDxf,
  productsWithoutPhoto,
  search,
  selectedProduct,
  removeDxfFile,
  removeManufacturingFile,
  removeProductImage,
  saveProduct,
  stepperDialogVisible,
  stepperMode,
  totalRecords,
  totalProducts,
  changePage,
} = useAdminProducts()

const { imagePreviewTitle, imagePreviewUrl, imagePreviewVisible, openImagePreview } = useImagePreview()
const { isImageAvailable, markImageAsFailed } = useImageAvailability()

function hasProductImage(product: Product): boolean {
  const imagePath = product.thumbnailPath || product.imagePath
  return isImageAvailable(imagePath)
}

const animatedTotalProducts = useAnimatedNumber(totalProducts)
const animatedProductsWithDxf = useAnimatedNumber(productsWithDxf)
const animatedProductsWithAssignee = useAnimatedNumber(productsWithAssignee)
const animatedProductsWithoutPhoto = useAnimatedNumber(productsWithoutPhoto)

function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined ? '-' : new Intl.NumberFormat('pl-PL').format(value)
}

function getProductFilesCount(product: {
  dxfFiles: unknown[]
  manufacturingFiles: unknown[]
}): number {
  return product.dxfFiles.length + product.manufacturingFiles.length
}
</script>

<template>
  <main class="products-admin">
    <AdminSectionHeader eyebrow="Katalog" title="Produkty" description="Zarządzaj katalogiem produktów, specyfikacjami i plikami produkcyjnymi.">
      <template #actions><Button type="button" label="Dodaj produkt" @click="openCreateDialog">
        <template #icon>
          <PackagePlus :size="17" />
        </template>
      </Button></template>

      <template #metrics><section class="products-metrics" aria-label="Podsumowanie produktów">
      <AdminMetricCard :index="0">
        <Boxes :size="18" />
        <span>Produkty</span>
        <strong>{{ animatedTotalProducts }}</strong>
      </AdminMetricCard>
      <AdminMetricCard :index="1">
        <FileArchive :size="18" />
        <span>Z DXF</span>
        <strong>{{ animatedProductsWithDxf }}</strong>
      </AdminMetricCard>
      <AdminMetricCard :index="2">
        <UserRoundCheck :size="18" />
        <span>Z opiekunem</span>
        <strong>{{ animatedProductsWithAssignee }}</strong>
      </AdminMetricCard>
      <AdminMetricCard class="products-metrics__accent" :index="3">
        <Images :size="18" />
        <span>Bez zdjęcia</span>
        <strong>{{ animatedProductsWithoutPhoto }}</strong>
      </AdminMetricCard>
    </section></template>
    </AdminSectionHeader>

    <section class="products-workspace">
      <div class="products-list-panel">
        <div class="products-toolbar">
          <label class="products-search">
            <Search :size="16" />
            <InputText v-model="search" placeholder="Szukaj SKU albo modelu" />
          </label>

          <Select
            v-model="departmentId"
            :options="departmentOptions"
            option-label="label"
            option-value="value"
            class="products-department-filter"
          />
        </div>

        <DataTable
          v-model:selection="selectedProduct"
          v-model:context-menu-selection="contextMenuProduct"
          :value="products"
          data-key="id"
          selection-mode="single"
          :loading="isLoading"
          lazy
          paginator
          :first="(page - 1) * pageSize"
          :rows="pageSize"
          :rows-per-page-options="[20, 30, 40]"
          :total-records="totalRecords"
          scrollable
          scroll-height="calc(100vh - 360px)"
          class="products-table"
          @page="changePage"
          @row-contextmenu="openContextMenu"
        >
          <Column field="model" header="Produkt">
            <template #body="{ data }">
              <div class="product-cell">
                <AppImage
                  class="product-cell__image"
                  :thumbnail-path="data.thumbnailPath"
                  :image-path="data.imagePath"
                  alt=""
                />
                <div>
                  <strong>{{ data.model }}</strong>
                  <span>{{ data.skuCode }}</span>
                </div>
              </div>
            </template>
          </Column>

          <Column header="Dział">
            <template #body="{ data }">
              <Tag
                :value="data.department.name"
                :style="getDepartmentBadgeStyle(data.department.color)"
              />
            </template>
          </Column>

          <Column header="Wymiary">
            <template #body="{ data }">
              {{ data.manualDimensions || '-' }}
            </template>
          </Column>

          <Column header="Pliki">
            <template #body="{ data }">
              <div class="file-count">
                <FileArchive :size="15" />
                {{ getProductFilesCount(data) }}
              </div>
            </template>
          </Column>

          <Column header="Opiekun">
            <template #body="{ data }">
              {{ data.assignedTo?.username || '-' }}
            </template>
          </Column>
        </DataTable>
      </div>

      <aside class="product-details" aria-label="Szczegóły produktu">
        <template v-if="selectedProduct">
          <button
            type="button"
            class="product-details__media"
            :disabled="!hasProductImage(selectedProduct)"
            :title="hasProductImage(selectedProduct) ? 'Otwórz zdjęcie' : 'Brak zdjęcia'"
            @click="openImagePreview({
              imagePath: selectedProduct.imagePath,
              thumbnailPath: selectedProduct.thumbnailPath,
              title: selectedProduct.model,
            })"
          >
            <AppImage
              :thumbnail-path="selectedProduct.thumbnailPath"
              :image-path="selectedProduct.imagePath"
              alt=""
              @error="markImageAsFailed"
            />
          </button>

          <div class="product-details__title">
            <Tag
              :value="selectedProduct.department.name"
              :style="getDepartmentBadgeStyle(selectedProduct.department.color)"
            />
            <h2>{{ selectedProduct.model }}</h2>
            <p>{{ selectedProduct.skuCode }}</p>
          </div>

          <dl class="product-details__grid">
            <div>
              <dt>Wymiar</dt>
              <dd>{{ selectedProduct.manualDimensions || '-' }}</dd>
            </div>
            <div>
              <dt>Waga</dt>
              <dd>
                {{
                  selectedProduct.weightKg ? `${formatNumber(selectedProduct.weightKg)} kg` : '-'
                }}
              </dd>
            </div>
            <div>
              <dt>Magazyn</dt>
              <dd>{{ selectedProduct.warehousePosition || '-' }}</dd>
            </div>
            <div>
              <dt>MOQ</dt>
              <dd>{{ formatNumber(selectedProduct.moq) }}</dd>
            </div>
            <div>
              <dt>Stan obecny</dt>
              <dd>{{ formatNumber(selectedProduct.currentStock) }}</dd>
            </div>
            <div>
              <dt>Min / Max</dt>
              <dd>
                {{ formatNumber(selectedProduct.minStock) }} /
                {{ formatNumber(selectedProduct.maxStock) }}
              </dd>
            </div>
            <div>
              <dt>Opiekun</dt>
              <dd>{{ selectedProduct.assignedTo?.username || '-' }}</dd>
            </div>
            <div>
              <dt>Elementy produkcyjne</dt>
              <dd>{{ selectedProduct.productionElements.length }}</dd>
            </div>
          </dl>

          <section class="product-details__section">
            <h3>Załączniki</h3>
            <div class="asset-row" :class="{ 'is-missing': selectedProduct.dxfFiles.length === 0 }">
              <CheckCircle2 v-if="selectedProduct.dxfFiles.length > 0" :size="15" />
              <XCircle v-else :size="15" />
              <span>DXF: {{ selectedProduct.dxfFiles.length }}</span>
            </div>
            <div
              class="asset-row"
              :class="{ 'is-missing': selectedProduct.manufacturingFiles.length === 0 }"
            >
              <CheckCircle2 v-if="selectedProduct.manufacturingFiles.length > 0" :size="15" />
              <XCircle v-else :size="15" />
              <span>Instrukcje wytwarzania: {{ selectedProduct.manufacturingFiles.length }}</span>
            </div>
            <div
              class="asset-row"
              :class="{ 'is-missing': selectedProduct.productionElements.length === 0 || selectedProduct.productionElements.some((element) => !element.dxfFilePath) }"
            >
              <CheckCircle2
                v-if="selectedProduct.productionElements.length > 0 && selectedProduct.productionElements.every((element) => element.dxfFilePath)"
                :size="15"
              />
              <XCircle v-else :size="15" />
              <span>DXF elementów: {{ selectedProduct.productionElements.filter((element) => element.dxfFilePath).length }}</span>
            </div>
          </section>

          <section class="product-details__section">
            <h3>Statystyki</h3>
            <div class="asset-row">
              <span>Braki</span>
              <strong>{{ formatNumber(selectedProduct.stats?.totalFromShortages) }}</strong>
            </div>
            <div class="asset-row">
              <span>Hurt</span>
              <strong>{{ formatNumber(selectedProduct.stats?.totalFromWholesale) }}</strong>
            </div>
          </section>

          <div class="product-details__actions">
            <Button
              type="button"
              label="Edytuj"
              severity="secondary"
              outlined
              @click="openEditDialog(selectedProduct)"
            >
              <template #icon>
                <Pencil :size="15" />
              </template>
            </Button>
            <Button
              type="button"
              label="Usuń"
              severity="danger"
              outlined
              @click="confirmDeleteProduct(selectedProduct)"
            >
              <template #icon>
                <Trash2 :size="15" />
              </template>
            </Button>
          </div>

          <p class="product-details__date">
            Aktualizacja: {{ formatDate(selectedProduct.updatedAt) }}
          </p>
        </template>

        <div v-else class="product-details__empty">
          <ImageOff :size="26" />
          <span>Wybierz produkt z listy.</span>
        </div>
      </aside>
    </section>

    <ProductCreateStepperDialog
      v-model:visible="stepperDialogVisible"
      :mode="stepperMode"
      :product="editedProduct"
      :departments="departments"
      :assignees="assignees"
      :containers="containers"
      :saving="isSaving"
      :managing-asset="isManagingAsset"
      @save="saveProduct"
      @delete-dxf-file="removeDxfFile"
      @delete-manufacturing-file="removeManufacturingFile"
    />

    <ContextMenu ref="contextMenu" :model="contextMenuItems" class="products-context-menu">
      <template #item="{ item, props }">
        <a
          v-bind="props.action"
          class="products-context-menu__item"
          :class="{ 'is-danger': item.label === 'Usuń produkt' }"
        >
          <Pencil v-if="item.label === 'Edytuj produkt'" :size="15" />
          <Download v-else-if="item.label === 'Pobierz pliki produktu'" :size="15" />
          <Trash2 v-else :size="15" />
          <span>{{ item.label }}</span>
        </a>
      </template>
    </ContextMenu>

    <AppImagePreviewDialog
      v-model:visible="imagePreviewVisible"
      :image-url="imagePreviewUrl"
      :title="imagePreviewTitle"
    />
  </main>
</template>

<style scoped>
.products-admin {
  min-width: 0;
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}

.products-admin__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.products-admin__header p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.products-admin__header h1 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}

.products-admin__header span {
  display: block;
  margin-top: 7px;
  color: var(--app-text-muted);
  font-size: 0.9rem;
}

.products-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.products-metrics article {
  min-height: 96px;
  display: grid;
  gap: 8px;
  align-content: center;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 16px;
  background: var(--app-surface);
}

.products-metrics svg {
  color: var(--app-primary);
}

.products-metrics span {
  color: #65738a;
  font-size: 0.8rem;
  font-weight: 750;
}

.products-metrics strong {
  color: var(--app-text-heading);
  font-size: 1.48rem;
}

.products-workspace {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 18px;
}

.products-list-panel,
.product-details {
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}

.products-list-panel {
  overflow: hidden;
}

.products-toolbar {
  display: grid;
  grid-template-columns: minmax(240px, 1fr) 260px;
  gap: 12px;
  padding: 14px;
  border-bottom: 1px solid var(--app-border);
}

.products-search {
  position: relative;
  display: block;
}

.products-search svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: var(--app-text-muted);
}

.products-search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 38px;
}

.products-department-filter {
  width: 100%;
}

.products-table {
  font-size: 0.9rem;
}

.product-cell {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 11px;
}

.product-cell__image {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
  background: var(--app-surface-muted);
  color: #8a99ae;
  line-height: 0;
}

.product-cell > div strong,
.product-cell > div span {
  display: block;
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-cell strong {
  color: var(--app-text-heading);
}

.product-cell > div span,
.file-count {
  color: #68768c;
  font-size: 0.82rem;
}

.file-count {
  display: flex;
  align-items: center;
  gap: 6px;
}

.product-details {
  display: grid;
  gap: 18px;
  align-content: start;
  padding: 16px;
}

.product-details__media {
  aspect-ratio: 16 / 10;
  display: grid;
  place-items: center;
  width: 100%;
  border: 0;
  border-radius: var(--app-radius-md);
  background: var(--app-surface-muted);
  color: #8a99ae;
  cursor: pointer;
  overflow: hidden;
}

.product-details__media:disabled {
  cursor: default;
}

.product-details__media :deep(img),
.product-details__media :deep(.app-image__placeholder) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-details__title {
  display: grid;
  gap: 7px;
}

.product-details__title h2 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.16rem;
}

.product-details__title p,
.product-details__date {
  margin: 0;
  color: #6d7b91;
  font-size: 0.86rem;
}

.product-details__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.product-details__grid div,
.product-details__section {
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 12px;
  background: var(--app-bg);
}

.product-details__grid dt {
  color: #7a899f;
  font-size: 0.74rem;
  font-weight: 800;
}

.product-details__grid dd {
  margin: 5px 0 0;
  color: var(--app-text-heading);
  font-weight: 750;
}

.product-details__section {
  display: grid;
  gap: 10px;
}

.product-details__section h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 0.92rem;
}

.asset-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: #4f5f76;
  font-size: 0.86rem;
}

.asset-row svg {
  color: #16a34a;
}

.asset-row.is-missing svg {
  color: var(--app-danger);
}

.product-details__empty {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

.product-details__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.products-context-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.products-context-menu__item.is-danger {
  color: var(--app-danger);
}


@media (max-width: 1180px) {
  .products-workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .products-admin {
    padding: 18px;
  }

  .products-admin__header,
  .products-toolbar {
    grid-template-columns: 1fr;
  }

  .products-admin__header {
    align-items: stretch;
    flex-direction: column;
  }

  .products-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.products-metrics__accent { border-color: var(--color-primary-100) !important; background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important; }
.products-metrics__accent svg, .products-metrics__accent span, .products-metrics__accent strong { color: var(--color-white); }
.products-metrics__accent span { color: color-mix(in srgb, var(--color-white) 74%, transparent); }
</style>
