<script setup lang="ts">
import {
  Archive,
  CopyPlus,
  FileWarning,
  FilterX,
  PackageSearch,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Scissors,
} from '@lucide/vue'
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'

import ShortageFormDialog from './components/ShortageFormDialog.vue'
import ShortageDetailsDialog from './components/ShortageDetailsDialog.vue'
import ShortagesTable from './components/ShortagesTable.vue'
import { useShortagesPage } from './composables/useShortagesPage'
import AppImagePreviewDialog from '@/components/common/AppImagePreviewDialog.vue'
import TableColumnSettingsDialog from '@/components/common/TableColumnSettingsDialog.vue'
import DepartmentPicker from '@/components/layout/DepartmentPicker.vue'
import AppFilterBar from '@/components/layout/AppFilterBar.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useTableColumns, type TableColumnDefinition } from '@/composables/ui/tables/useTableColumns'
import { useAuthStore } from '@/stores/auth.store'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import { copyTextToClipboard } from '@/utils/browser/copyTextToClipboard'

const toast = useAppToast()
const authStore = useAuthStore()
const tableColumnsDialogVisible = ref(false)
const shortageDetailsVisible = ref(false)
const selectedShortage = ref<Shortage | null>(null)
const shortagesTableColumns: TableColumnDefinition[] = [
  { key: 'product', label: 'Produkt', locked: true },
  { key: 'dimensions', label: 'Wymiar' },
  { key: 'image', label: 'Zdjęcie' },
  { key: 'quantity', label: 'Ilość' },
  { key: 'status', label: 'Status' },
  { key: 'assignee', label: 'Osoba odpowiedzialna' },
  { key: 'laser', label: 'Laser' },
  { key: 'dxf', label: 'DXF' },
  { key: 'notes', label: 'Uwagi' },
  { key: 'actions', label: 'Akcje', locked: true },
]
const {
  columnOrder,
  orderedColumns,
  visibleColumnKeys,
} = useTableColumns(
  computed(() => `monday:table-columns:v1:shortages:${authStore.user?.id ?? 'anonymous'}`),
  shortagesTableColumns,
)

const {
  accessibleDepartments,
  activeShortages,
  archiveConfirmVisible,
  archiveShortage,
  assignees,
  canEditShortages,
  canUseDepartment,
  changeShortageAssignment,
  changeShortageLaser,
  changeStatus,
  clearFilters,
  confirmArchiveShortage,
  confirmDuplicate,
  cutQuantity,
  departmentSlug,
  duplicateVisible,
  filteredShortages,
  form,
  formError,
  formVisible,
  goToDepartment,
  imagePreviewTitle,
  imagePreviewUrl,
  imagePreviewVisible,
  highlightedShortageId,
  isPageLoadingVisible,
  isSaving,
  laserOptions,
  lasers,
  loadPageData,
  lockedShortageIds,
  manualShortageBlockedVisible,
  shortagesWithoutLaser,
  openCreateDialog,
  openEditDialog,
  openImagePreview,
  products,
  productsById,
  requestedDepartmentExists,
  saveShortage,
  search,
  selectedLaserId,
  selectedStatus,
  shortageToArchive,
  statusOptions,
  statuses,
  totalQuantity,
  uploadProductDxf,
  uploadingDxfShortageId,
} = useShortagesPage()

async function copySku(skuCode: string): Promise<void> {
  if (!skuCode) return

  await copyTextToClipboard(skuCode)
  toast.info('SKU skopiowane', skuCode)
}

function openShortageDetails(shortage: Shortage): void {
  selectedShortage.value = shortage
  shortageDetailsVisible.value = true
}
</script>

<template>
  <main class="shortages-page">
    <AppPageHeader
      eyebrow="Braki"
      title="Braki aktywne"
      description="Aktywne braki produkcyjne, szybkie statusy, zdjęcia i ręczne zgłoszenia."
      :icon="PackageSearch"
    >
      <template #actions>
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Ustaw kolumny"
          aria-label="Ustaw kolumny"
          @click="tableColumnsDialogVisible = true"
        >
          <Settings2 :size="18" />
        </Button>
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadPageData"
        >
          <RefreshCw :size="18" />
        </Button>
        <Button
          v-if="canEditShortages"
          type="button"
          label="Dodaj brak"
          data-tour="shortages-create"
          @click="openCreateDialog"
        >
          <Plus :size="18" />
        </Button>
      </template>
    </AppPageHeader>

    <Message v-if="!isPageLoadingVisible && !requestedDepartmentExists" severity="error">
      Nie znaleziono działu „{{ departmentSlug }}”.
    </Message>

    <Message v-else-if="!isPageLoadingVisible && !canUseDepartment" severity="warn">
      Nie masz dostępu do tego działu.
    </Message>

    <template v-else>
      <DepartmentPicker
        :departments="accessibleDepartments"
        :selected-slug="departmentSlug"
        data-tour="shortages-department"
        @select="goToDepartment"
      />

      <AppStatistics
        aria-label="Podsumowanie braków"
        :items="[
          { icon: FileWarning, label: 'Aktywne', value: activeShortages.length },
          { icon: PackageSearch, label: 'Sztuki', value: totalQuantity },
          { icon: Scissors, label: 'Wycięte szt.', value: cutQuantity },
          { icon: Scissors, label: 'Bez przypisanego lasera', value: shortagesWithoutLaser, attention: shortagesWithoutLaser > 0 },
        ]"
      />

      <AppFilterBar aria-label="Filtry braków" data-tour="shortages-filters">
        <template #search>
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po SKU lub nazwie" />
        </template>

        <Select
          v-model="selectedStatus"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          placeholder="Status"
          :show-clear="Boolean(selectedStatus)"
        />

        <Select
          v-model="selectedLaserId"
          :options="laserOptions"
          option-label="label"
          option-value="value"
          placeholder="Laser"
          :show-clear="Boolean(selectedLaserId)"
        />

        <template #actions>
          <Button
            type="button"
            severity="secondary"
            outlined
            title="Wyczyść filtry"
            aria-label="Wyczyść filtry"
            @click="clearFilters"
          >
            <FilterX :size="17" />
          </Button>
        </template>
      </AppFilterBar>

      <section class="shortages-page__table-wrap">
        <div v-if="isPageLoadingVisible" class="shortages-page__state">
          <ProgressSpinner />
          <span>Ładuję braki...</span>
        </div>

        <div v-else-if="filteredShortages.length === 0" class="shortages-page__state">
          <PackageSearch :size="44" />
          <strong>Brak pozycji</strong>
          <span>Nie ma aktywnych braków dla wybranych filtrów.</span>
        </div>

        <ShortagesTable
          v-else
          :shortages="filteredShortages"
          :statuses="statuses"
          :laser-options="laserOptions"
          :products-by-id="productsById"
          :assignees="assignees"
          :can-edit-shortages="canEditShortages"
          :can-edit-assignments="canEditShortages"
          :highlighted-shortage-id="highlightedShortageId"
          :locked-shortage-ids="lockedShortageIds"
          :uploading-dxf-shortage-id="uploadingDxfShortageId"
          :columns="orderedColumns"
          @archive="archiveShortage"
          @copy-sku="copySku"
          @details="openShortageDetails"
          @edit="openEditDialog"
          @open-image="openImagePreview"
          @status="changeStatus"
          @assignment="changeShortageAssignment"
          @laser="changeShortageLaser"
          @upload-dxf="uploadProductDxf"
        />
      </section>
    </template>

    <TableColumnSettingsDialog
      v-model:visible="tableColumnsDialogVisible"
      v-model:column-order="columnOrder"
      v-model:visible-column-keys="visibleColumnKeys"
      :columns="shortagesTableColumns"
    />

    <ShortageFormDialog
      v-model:visible="formVisible"
      :form="form"
      :products="products"
      :assignees="assignees"
      :can-edit-assignments="canEditShortages"
      :statuses="statuses"
      :lasers="lasers"
      :departments="accessibleDepartments"
      :error="formError"
      :is-saving="isSaving"
      @save="() => saveShortage()"
    />

    <ShortageDetailsDialog
      v-model:visible="shortageDetailsVisible"
      :shortage="selectedShortage"
    />

    <Dialog
      v-model:visible="manualShortageBlockedVisible"
      modal
      :closable="false"
      :close-on-escape="false"
      :dismissable-mask="false"
      :draggable="false"
      :style="{ width: 'min(460px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>Nie można dodać ręcznego braku</strong>
      </template>

      <div class="shortages-page__manual-shortage-blocked">
        <Message severity="warn">
          W tym dziale jest włączone automatyczne drukowanie etykiet.
        </Message>
        <p>
          Ręczny brak nie ma produktu z katalogu potrzebnego do wydruku. Poproś administratora o zmianę konfiguracji działu albo wybierz produkt z katalogu.
        </p>
        <footer>
          <Button type="button" label="Wróć do formularza" @click="manualShortageBlockedVisible = false" />
        </footer>
      </div>
    </Dialog>

    <Dialog
      v-model:visible="duplicateVisible"
      modal
      :closable="false"
      :dismissable-mask="false"
      :draggable="false"
      :style="{ width: 'min(460px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>Dodać brak ponownie?</strong>
      </template>

      <div class="shortages-page__duplicate">
        <span class="shortages-page__duplicate-icon"><CopyPlus :size="22" /></span>
        <div>
          <strong>Ten produkt był już niedawno zgłoszony.</strong>
          <p>Dodanie go ponownie utworzy osobny brak.</p>
        </div>
        <footer>
          <Button
            type="button"
            label="Wróć"
            severity="secondary"
            outlined
            @click="duplicateVisible = false"
          />
          <Button
            type="button"
            label="Dodaj mimo to"
            :loading="isSaving"
            @click="confirmDuplicate"
          />
        </footer>
      </div>
    </Dialog>

    <Dialog
      v-model:visible="archiveConfirmVisible"
      modal
      :draggable="false"
      :style="{ width: 'min(440px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>Archiwizować brak?</strong>
      </template>

      <div class="shortages-page__archive-confirm">
        <span class="shortages-page__archive-icon"><Archive :size="23" /></span>
        <div>
          <strong>{{ shortageToArchive?.skuCode || shortageToArchive?.productName || 'Wybrany brak' }}</strong>
          <p>Po archiwizacji brak zniknie z aktywnej listy. Operacji nie można cofnąć z tego widoku.</p>
        </div>
        <footer>
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="archiveConfirmVisible = false"
          />
          <Button
            type="button"
            label="Archiwizuj"
            severity="danger"
            @click="confirmArchiveShortage"
          />
        </footer>
      </div>
    </Dialog>

    <AppImagePreviewDialog
      v-model:visible="imagePreviewVisible"
      :image-url="imagePreviewUrl"
      :title="imagePreviewTitle"
    />
  </main>
</template>

<style scoped>
.shortages-page {
  display: grid;
  gap: 18px;
}

.shortages-page__archive-confirm {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.shortages-page__archive-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--app-danger) 12%, transparent);
  color: var(--app-danger);
}

.shortages-page__archive-confirm strong {
  display: block;
  overflow: hidden;
  color: var(--app-text);
  font-size: 0.96rem;
  font-weight: 950;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shortages-page__archive-confirm p {
  margin: 6px 0 0;
  color: var(--app-text-muted);
  font-weight: 700;
  line-height: 1.55;
}

.shortages-page__archive-confirm footer {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.shortages-page__table-wrap {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--app-surface);
  box-shadow: 0 16px 42px color-mix(in srgb, var(--color-primary-900) 7%, transparent);
}

.shortages-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.shortages-page__state strong {
  color: var(--app-text);
  font-weight: 950;
}

.shortages-page__duplicate {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.shortages-page__manual-shortage-blocked {
  display: grid;
  gap: 12px;
}

.shortages-page__manual-shortage-blocked :deep(.p-message) {
  margin: 1px 0 0;
}

.shortages-page__manual-shortage-blocked p {
  margin: 0;
  color: var(--app-text-muted);
  font-weight: 700;
  line-height: 1.55;
}

.shortages-page__manual-shortage-blocked footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
}

.shortages-page__duplicate-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--app-primary) 10%, transparent);
  color: var(--app-primary);
}

.shortages-page__duplicate strong {
  display: block;
  color: var(--app-text);
  font-size: 0.94rem;
  font-weight: 900;
}

.shortages-page__duplicate p {
  margin: 5px 0 0;
  color: var(--app-text-muted);
  font-weight: 700;
  line-height: 1.55;
}

.shortages-page__duplicate footer {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}


@media (max-width: 1240px) {
  .shortages-page__table-wrap {
    overflow-x: auto;
  }

  .shortages-page__table-wrap :deep(.shortages-table) {
    min-width: 980px;
  }
}

</style>
