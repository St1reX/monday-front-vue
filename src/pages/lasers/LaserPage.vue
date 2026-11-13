<script setup lang="ts">
import { ref } from 'vue'
import {
  Filter,
  PackageOpen,
  RefreshCcw,
  Search,
  Sparkles,
  Zap,
} from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import type { SelectMethods } from 'primevue/select'

import LaserDxfUploadDialog from './components/LaserDxfUploadDialog.vue'
import LaserHistoryTable from './components/LaserHistoryTable.vue'
import LaserQueueTable from './components/LaserQueueTable.vue'
import { useLaserPage } from './composables/useLaserPage'
import AppImagePreviewDialog from '@/components/common/AppImagePreviewDialog.vue'
import AppFilterBar from '@/components/layout/AppFilterBar.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'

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
  sourceFilter,
  sourceOptions,
  uploadDxf,
} = useLaserPage()

const laserSelect = ref<SelectMethods | null>(null)
const sourceSelect = ref<SelectMethods | null>(null)

function showLaserOptions(): void {
  laserSelect.value?.show(true)
}

function showSourceOptions(): void {
  sourceSelect.value?.show(true)
}
</script>

<template>
  <main class="laser-page">
    <AppPageHeader
      eyebrow="Produkcja"
      title="Laser"
      description="Kolejka cięcia z zamówień hurtowych i braków oraz historia ostatnich pozycji."
      :icon="Zap"
    >
      <template #actions>
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          :loading="isListLoadingVisible"
          @click="refreshCurrentLaser"
        >
          <RefreshCcw :size="18" />
        </Button>
      </template>
    </AppPageHeader>

    <AppStatistics
      aria-label="Podsumowanie lasera"
      :items="[
        { icon: Zap, label: 'Maszyna', value: selectedLaser?.name ?? 'Brak' },
        { icon: PackageOpen, label: 'Pozycje', value: queueCount },
        { icon: Sparkles, label: 'Historia 24h', value: history.length },
      ]"
    />

    <section class="laser-page__selectors">
      <section class="laser-page__selector" aria-label="Wybór lasera" data-tour="laser-machine">
        <span class="laser-page__selector-icon"><Zap :size="18" /></span>
        <div class="laser-page__selector-content">
          <span>Wybrany laser</span>
          <strong>{{ selectedLaser?.name ?? 'Brak aktywnego lasera' }}</strong>
        </div>
        <Button
          type="button"
          label="Zmień"
          severity="secondary"
          outlined
          size="small"
          :disabled="!activeLasers.length"
          @click="showLaserOptions"
        />
        <Select
          ref="laserSelect"
          v-model="selectedLaserId"
          class="laser-page__selector-select"
          :options="activeLasers"
          option-label="name"
          option-value="id"
          aria-label="Wybierz laser"
          :disabled="!activeLasers.length"
        />
      </section>

      <section class="laser-page__selector" aria-label="Źródło kolejki" data-tour="laser-source">
        <span class="laser-page__selector-icon"><PackageOpen :size="18" /></span>
        <div class="laser-page__selector-content">
          <span>Źródło kolejki</span>
          <strong>{{ sourceOptions.find((option) => option.value === sourceFilter)?.label ?? '-' }}</strong>
        </div>
        <Button
          type="button"
          label="Zmień"
          severity="secondary"
          outlined
          size="small"
          @click="showSourceOptions"
        />
        <Select
          ref="sourceSelect"
          v-model="sourceFilter"
          class="laser-page__selector-select"
          :options="sourceOptions"
          option-label="label"
          option-value="value"
          aria-label="Wybierz źródło kolejki"
        >
          <template #option="{ option }">
            <div class="laser-page__source-option">
              <span>{{ option.label }}</span>
              <strong>{{ option.count }}</strong>
            </div>
          </template>
        </Select>
      </section>
    </section>

    <AppFilterBar aria-label="Filtry kolejki" data-tour="laser-filters">
      <template #search>
        <Search :size="18" />
        <InputText
          v-model="search"
          placeholder="Szukaj po nazwie, SKU, wymiarze lub zamówieniu"
        />
      </template>

      <Select
        v-model="departmentFilter"
        :options="departmentOptions"
        option-label="label"
        option-value="value"
        :show-clear="Boolean(departmentFilter)"
        placeholder="Dział"
      />

      <Select
        v-model="orderFilter"
        :options="orderOptions"
        option-label="label"
        option-value="value"
        :show-clear="Boolean(orderFilter)"
        placeholder="Zamówienie"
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
          <template #icon>
            <Filter :size="16" />
          </template>
        </Button>
      </template>
    </AppFilterBar>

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

    <AppImagePreviewDialog
      v-model:visible="imagePreviewVisible"
      :image-url="imagePreviewUrl"
      :title="imagePreviewTitle"
    />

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

.laser-page__selectors {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.laser-page__selector {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 68px;
  padding: 12px 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--color-white);
  box-shadow: var(--app-shadow-sm);
}

.laser-page__selector-icon {
  width: 36px;
  height: 36px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.laser-page__selector-content {
  min-width: 0;
  display: grid;
  flex: 1;
  gap: 2px;
}

.laser-page__selector-content span {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}

.laser-page__selector-content strong {
  overflow: hidden;
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.laser-page__selector-select {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.laser-page__source-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  width: 100%;
}

.laser-page__source-option strong {
  min-width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-pill);
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.76rem;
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
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 74%, transparent);
}


@media (max-width: 1280px) {
  .laser-page__workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .laser-page__selectors {
    grid-template-columns: 1fr;
  }
}
</style>
