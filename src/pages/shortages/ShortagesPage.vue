<script setup lang="ts">
import {
  Archive,
  FileWarning,
  FilterX,
  ImagePlus,
  PackageSearch,
  Plus,
  RefreshCw,
  Search,
  Scissors,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import ShortageFormDialog from './components/ShortageFormDialog.vue'
import ShortagesTable from './components/ShortagesTable.vue'
import { useShortagesPage } from './composables/useShortagesPage'
import AppImage from '@/components/common/AppImage.vue'

const {
  accessibleDepartments,
  activeShortages,
  archiveConfirmVisible,
  archiveShortage,
  canEditShortages,
  canUseDepartment,
  changeStatus,
  clearFilters,
  confirmArchiveShortage,
  confirmDuplicate,
  currentDepartment,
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
  manualCount,
  openCreateDialog,
  openEditDialog,
  openImage,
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
</script>

<template>
  <main class="shortages-page">
    <section class="shortages-page__toolbar">
      <div class="shortages-page__title">
        <span class="shortages-page__title-mark">
          <PackageSearch :size="23" />
        </span>
        <div>
          <Tag value="Braki" severity="danger" />
          <h1>{{ currentDepartment?.name ?? 'Dział' }}</h1>
          <p>Aktywne braki produkcyjne, szybkie statusy, zdjęcia i ręczne zgłoszenia.</p>
        </div>
      </div>

      <div class="shortages-page__actions">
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
      </div>
    </section>

    <Message v-if="!isPageLoadingVisible && !requestedDepartmentExists" severity="error">
      Nie znaleziono działu „{{ departmentSlug }}”.
    </Message>

    <Message v-else-if="!isPageLoadingVisible && !canUseDepartment" severity="warn">
      Nie masz dostępu do tego działu.
    </Message>

    <template v-else>
      <section class="shortages-page__departments" data-tour="shortages-department">
        <button
          v-for="department in accessibleDepartments"
          :key="department.id"
          class="shortages-page__department"
          :class="{ 'is-active': department.slug === departmentSlug }"
          type="button"
          @click="goToDepartment(department.slug)"
        >
          <strong>{{ department.shortcut || department.name.charAt(0) }}</strong>
          <span>{{ department.name }}</span>
        </button>
      </section>

      <section class="shortages-page__summary" aria-label="Podsumowanie braków">
        <div>
          <FileWarning :size="19" />
          <span>Aktywne</span>
          <strong>{{ activeShortages.length }}</strong>
        </div>
        <div>
          <PackageSearch :size="19" />
          <span>Sztuki</span>
          <strong>{{ totalQuantity }}</strong>
        </div>
        <div>
          <Scissors :size="19" />
          <span>Wycięte szt.</span>
          <strong>{{ cutQuantity }}</strong>
        </div>
        <div>
          <ImagePlus :size="19" />
          <span>Ręczne zgłoszenia</span>
          <strong>{{ manualCount }}</strong>
        </div>
      </section>

      <section class="shortages-page__filters" data-tour="shortages-filters">
        <span class="shortages-page__search">
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po SKU, nazwie lub autorze" />
        </span>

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

        <Button
          type="button"
          class="shortages-page__clear-filters"
          severity="secondary"
          outlined
          label="Wyczyść"
          @click="clearFilters"
        >
          <FilterX :size="17" />
        </Button>
      </section>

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
          :products-by-id="productsById"
          :can-edit-shortages="canEditShortages"
          :highlighted-shortage-id="highlightedShortageId"
          :locked-shortage-ids="lockedShortageIds"
          :uploading-dxf-shortage-id="uploadingDxfShortageId"
          @archive="archiveShortage"
          @edit="openEditDialog"
          @open-image="openImage"
          @status="changeStatus"
          @upload-dxf="uploadProductDxf"
        />
      </section>
    </template>

    <ShortageFormDialog
      v-model:visible="formVisible"
      :form="form"
      :products="products"
      :statuses="statuses"
      :lasers="lasers"
      :departments="accessibleDepartments"
      :error="formError"
      :is-saving="isSaving"
      @save="() => saveShortage()"
    />

    <Dialog
      v-model:visible="duplicateVisible"
      modal
      :draggable="false"
      :style="{ width: 'min(460px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>Podobny brak już istnieje</strong>
      </template>

      <div class="shortages-page__duplicate">
        <p>Backend zablokował dodanie, bo ten SKU był zgłaszany niedawno.</p>
        <div>
          <Button
            type="button"
            label="Anuluj"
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
        </div>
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

    <Dialog
      v-model:visible="imagePreviewVisible"
      modal
      :draggable="false"
      :header="imagePreviewTitle"
      class="shortages-page__image-dialog"
    >
      <AppImage v-if="imagePreviewUrl" :source="imagePreviewUrl" :alt="imagePreviewTitle" />
    </Dialog>
  </main>
</template>

<style scoped>
.shortages-page {
  display: grid;
  gap: 18px;
}

.shortages-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(255, 245, 246, 0.7)),
    var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.shortages-page__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.shortages-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-danger);
  color: var(--color-white);
}

.shortages-page__title h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.shortages-page__title p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.shortages-page__actions,
.shortages-page__departments,
.shortages-page__duplicate div {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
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

.shortages-page__actions {
  justify-content: flex-end;
}

.shortages-page__departments {
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.shortages-page__department {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: 0 0 auto;
  padding: 7px 13px 7px 7px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text-soft);
  cursor: pointer;
  font-weight: 850;
}

.shortages-page__department strong {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.shortages-page__department.is-active {
  border-color: rgba(237, 28, 36, 0.24);
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.shortages-page__summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.shortages-page__summary div {
  min-height: 92px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 10px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.shortages-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}

.shortages-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.32rem;
  font-weight: 950;
}

.shortages-page__filters {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(280px, 1fr) repeat(3, minmax(150px, 220px)) auto;
  gap: 10px;
}

.shortages-page__search {
  position: relative;
  display: flex;
  align-items: center;
  height: 38px;
}

.shortages-page__search svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.shortages-page__search :deep(input) {
  width: 100%;
  padding-left: 38px;
}

.shortages-page__filters :deep(.p-inputtext),
.shortages-page__filters :deep(.p-select),
.shortages-page__clear-filters {
  height: 38px;
  min-height: 38px;
}

.shortages-page__filters :deep(.p-inputtext),
.shortages-page__filters :deep(.p-select-label),
.shortages-page__clear-filters :deep(.p-button-label) {
  line-height: 1;
}

.shortages-page__filters :deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
}

.shortages-page__clear-filters {
  align-self: center;
}

.shortages-page__table-wrap {
  overflow: hidden;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.07);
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
  gap: 14px;
}

.shortages-page__duplicate p {
  margin: 0;
  color: var(--app-text-muted);
  font-weight: 700;
  line-height: 1.55;
}

.shortages-page__duplicate div {
  justify-content: flex-end;
}

.shortages-page__image-dialog :deep(img),
.shortages-page__image-dialog :deep(.app-image__placeholder) {
  width: min(820px, 82vw);
  max-height: 78vh;
  object-fit: contain;
  border-radius: 8px;
}

@media (max-width: 1240px) {
  .shortages-page__filters,
  .shortages-page__summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .shortages-page__table-wrap {
    overflow-x: auto;
  }

  .shortages-page__table-wrap :deep(.shortages-table) {
    min-width: 980px;
  }
}

@media (max-width: 720px) {
  .shortages-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .shortages-page__actions {
    justify-content: flex-start;
  }

  .shortages-page__filters,
  .shortages-page__summary {
    grid-template-columns: 1fr;
  }

  .shortages-page__title {
    align-items: flex-start;
  }

  .shortages-page__title-mark {
    width: 46px;
    height: 46px;
  }
}
</style>
