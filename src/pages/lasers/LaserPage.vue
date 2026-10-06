<script setup lang="ts">
import {
  Filter,
  PackageOpen,
  RefreshCcw,
  Search,
  Sparkles,
  Zap,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import LaserDxfUploadDialog from './components/LaserDxfUploadDialog.vue'
import LaserHistoryTable from './components/LaserHistoryTable.vue'
import LaserQueueTable from './components/LaserQueueTable.vue'
import { useLaserPage } from './composables/useLaserPage'
import AppImage from '@/components/common/AppImage.vue'

const {
  activeLasers,
  clearFilters,
  copySku,
  departmentFilter,
  departmentOptions,
  dxfUploadError,
  dxfUploadItem,
  dxfUploadVisible,
  filteredOrders,
  groupedOrders,
  history,
  historyToShow,
  imagePreviewTitle,
  imagePreviewUrl,
  imagePreviewVisible,
  isListLoadingVisible,
  isPageLoadingVisible,
  isUploadingDxf,
  openDxfUpload,
  openImagePreview,
  openOrder,
  orderFilter,
  orderOptions,
  queueCount,
  refreshCurrentLaser,
  search,
  selectedLaser,
  selectedLaserId,
  setSourceFilter,
  sourceFilter,
  sourceOptions,
  uploadDxf,
} = useLaserPage()
</script>

<template>
  <main class="laser-page">
    <section class="laser-page__hero">
      <div class="laser-page__hero-title">
        <span class="laser-page__hero-mark"><Zap :size="23" /></span>
        <div>
          <Tag value="Produkcja" />
          <h1>Laser</h1>
          <p>Kolejka cięcia z zamówień hurtowych i braków oraz historia ostatnich pozycji.</p>
        </div>
      </div>

      <div class="laser-page__summary">
        <div>
          <Zap :size="20" />
          <span>Maszyna</span>
          <strong>{{ selectedLaser?.name ?? 'Brak' }}</strong>
        </div>
        <div>
          <PackageOpen :size="20" />
          <span>Pozycje</span>
          <strong>{{ queueCount }}</strong>
        </div>
        <div>
          <Sparkles :size="20" />
          <span>Historia 24h</span>
          <strong>{{ history.length }}</strong>
        </div>
      </div>
    </section>

    <section class="laser-page__tabs" aria-label="Lasery" data-tour="laser-machine">
      <button
        v-for="laser in activeLasers"
        :key="laser.id"
        type="button"
        class="laser-page__tab"
        :class="{ 'is-active': laser.id === selectedLaserId }"
        @click="selectedLaserId = laser.id"
      >
        <Zap :size="17" />
        <span>{{ laser.name }}</span>
      </button>
    </section>

    <section class="laser-page__toolbar" data-tour="laser-source">
      <div class="laser-page__source-tabs">
        <button
          v-for="option in sourceOptions"
          :key="option.value"
          type="button"
          class="laser-page__source-tab"
          :class="{ 'is-active': sourceFilter === option.value }"
          @click="setSourceFilter(option.value)"
        >
          <span>{{ option.label }}</span>
          <strong>{{ option.count }}</strong>
        </button>
      </div>

      <Button
        type="button"
        label="Odśwież"
        severity="secondary"
        outlined
        :loading="isListLoadingVisible"
        @click="refreshCurrentLaser"
      >
        <template #icon>
          <RefreshCcw :size="16" />
        </template>
      </Button>
    </section>

    <section class="laser-page__filters" data-tour="laser-filters">
      <label class="laser-page__search">
        <Search :size="18" />
        <InputText
          v-model="search"
          placeholder="Szukaj po nazwie, SKU, wymiarze lub zamówieniu"
          fluid
        />
      </label>

      <label>
        <span>Dział</span>
        <Select
          v-model="departmentFilter"
          :options="departmentOptions"
          option-label="label"
          option-value="value"
          :show-clear="Boolean(departmentFilter)"
          fluid
          placeholder="Wszystkie"
        />
      </label>

      <label>
        <span>Zamówienie</span>
        <Select
          v-model="orderFilter"
          :options="orderOptions"
          option-label="label"
          option-value="value"
          :show-clear="Boolean(orderFilter)"
          fluid
          placeholder="Wszystkie"
        />
      </label>

      <Button type="button" label="Wyczyść" severity="secondary" text @click="clearFilters">
        <template #icon>
          <Filter :size="16" />
        </template>
      </Button>
    </section>

    <div v-if="isPageLoadingVisible" class="laser-page__loading">
      <ProgressSpinner :stroke-width="4" aria-label="Ładowanie lasera" />
    </div>

    <Message v-else-if="!activeLasers.length" severity="info"> Brak aktywnych laserów. </Message>

    <section v-else class="laser-page__workspace">
      <LaserQueueTable
        :groups="groupedOrders"
        :visible-count="filteredOrders.length"
        :is-loading="isListLoadingVisible"
        @copy-sku="copySku"
        @preview-image="openImagePreview"
        @upload-dxf="openDxfUpload"
        @open-order="openOrder"
      />

      <LaserHistoryTable :items="historyToShow" :total-count="history.length" />
    </section>

    <Dialog
      v-model:visible="imagePreviewVisible"
      modal
      :draggable="false"
      :header="imagePreviewTitle"
      class="laser-page__image-dialog"
    >
      <AppImage v-if="imagePreviewUrl" :source="imagePreviewUrl" :alt="imagePreviewTitle" />
    </Dialog>

    <LaserDxfUploadDialog
      v-model:visible="dxfUploadVisible"
      :item="dxfUploadItem"
      :is-uploading="isUploadingDxf"
      :error="dxfUploadError"
      @submit="uploadDxf"
    />
  </main>
</template>

<style scoped>
.laser-page {
  display: grid;
  gap: 18px;
}

.laser-page__hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 18px 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.laser-page__hero-title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.laser-page__hero-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.laser-page__hero h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.laser-page__hero p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.laser-page__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(100px, 1fr));
  gap: 10px;
}

.laser-page__summary div {
  min-height: 72px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 12px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--color-neutral-50);
}

.laser-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 850;
  text-transform: uppercase;
}

.laser-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.08rem;
  font-weight: 950;
}

.laser-page__tabs,
.laser-page__toolbar,
.laser-page__filters {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.laser-page__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px;
}

.laser-page__tab,
.laser-page__source-tab {
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  font-weight: 850;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.laser-page__tab {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 13px;
}

.laser-page__tab:hover,
.laser-page__tab.is-active,
.laser-page__source-tab:hover,
.laser-page__source-tab.is-active {
  border-color: rgba(18, 31, 104, 0.2);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.laser-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px;
}

.laser-page__source-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.laser-page__source-tab {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 0 11px;
}

.laser-page__source-tab strong {
  min-width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(126, 131, 153, 0.12);
  font-size: 0.76rem;
}

.laser-page__filters {
  display: grid;
  grid-template-columns: minmax(260px, 1.4fr) minmax(180px, 0.7fr) minmax(220px, 0.9fr) auto;
  align-items: end;
  gap: 12px;
  padding: 14px;
}

.laser-page__filters label {
  min-width: 0;
  display: grid;
  gap: 6px;
}

.laser-page__filters label > span {
  color: var(--app-text-soft);
  font-size: 0.78rem;
  font-weight: 850;
}

.laser-page__search {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  color: var(--app-text-muted);
}

.laser-page__workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
  gap: 14px;
  align-items: start;
}

.laser-page__loading {
  min-height: 240px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.laser-page__image-dialog :deep(img),
.laser-page__image-dialog :deep(.app-image__placeholder) {
  width: min(820px, 82vw);
  max-height: 78vh;
  object-fit: contain;
  border-radius: 8px;
}

@media (max-width: 1280px) {
  .laser-page__workspace,
  .laser-page__filters {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .laser-page__toolbar {
    grid-template-columns: 1fr;
  }

  .laser-page__hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .laser-page__summary {
    width: 100%;
    grid-template-columns: 1fr;
  }

  .laser-page__toolbar {
    display: grid;
  }
}
</style>
