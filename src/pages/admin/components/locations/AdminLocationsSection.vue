<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Factory,
  MapPin,
  Map,
  Navigation,
  Pencil,
  Plus,
  Power,
  Search,
  Warehouse,
} from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'

import { useAnimatedNumber } from '@/composables/useAnimatedNumber'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'
import LocationFormDialog from './LocationFormDialog.vue'
import LocationMapDialog from './maps/LocationMapDialog.vue'
import { useAdminLocations } from './composables/useAdminLocations'

const {
  activeLocationKind,
  confirmDeleteLocation,
  dialogVisible,
  editedLocation,
  filteredLocations,
  getLocationKindLabel,
  isLoading,
  isSaving,
  loadLocations,
  locations,
  locationsWithAddress,
  locationsWithCoordinates,
  openCreateDialog,
  openEditDialog,
  saveLocation,
  search,
  selectedLocation,
} = useAdminLocations()

const locationMapVisible = ref(false)

const isWarehouse = computed(() => activeLocationKind.value === 'warehouse')
const singularLocationLabel = computed(() => (isWarehouse.value ? 'magazyn' : 'zakład produkcyjny'))
const sectionTitle = computed(() => (isWarehouse.value ? 'Magazyny' : 'Zakłady produkcyjne'))
const animatedLocationsCount = useAnimatedNumber(computed(() => locations.value.length))
const animatedAddressesCount = useAnimatedNumber(locationsWithAddress)
const animatedCoordinatesCount = useAnimatedNumber(locationsWithCoordinates)

function getAddress(location: LocationResponse): string {
  return [
    [location.street, location.buildingNumber].filter(Boolean).join(' '),
    [location.postalCode, location.city].filter(Boolean).join(' '),
    location.countryCode,
  ]
    .filter(Boolean)
    .join(', ')
}

function getCoordinates(location: LocationResponse): string | null {
  if (location.latitude === null || location.longitude === null) return null

  return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}
</script>

<template>
  <main class="locations-admin">
    <header class="locations-admin__header">
      <div>
        <p>Struktura firmy</p>
        <h1>Oddziały firmy</h1>
        <span>{{ isWarehouse ? 'Magazyny oraz ich dane adresowe.' : 'Zakłady produkcyjne oraz ich dane adresowe.' }}</span>
      </div>

      <div class="locations-admin__header-actions">
        <Button
          type="button"
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          @click="loadLocations"
        />
        <Button type="button" :label="`Dodaj ${singularLocationLabel}`" @click="openCreateDialog">
          <template #icon><Plus :size="16" /></template>
        </Button>
      </div>
    </header>

    <section class="locations-admin__context" :class="{ 'is-warehouse': isWarehouse }">
      <Warehouse v-if="isWarehouse" :size="21" />
      <Factory v-else :size="21" />
      <div>
        <strong>{{ sectionTitle }}</strong>
        <span>Lokalizacje wykorzystywane w procesach operacyjnych.</span>
      </div>
    </section>

    <section class="locations-metrics" :aria-label="`Podsumowanie ${getLocationKindLabel()}`">
      <article>
        <Warehouse v-if="isWarehouse" :size="18" />
        <Factory v-else :size="18" />
        <span>Łącznie</span>
        <strong>{{ animatedLocationsCount }}</strong>
      </article>
      <article>
        <MapPin :size="18" />
        <span>Z adresem</span>
        <strong>{{ animatedAddressesCount }}</strong>
      </article>
      <article>
        <Navigation :size="18" />
        <span>Ze współrzędnymi</span>
        <strong>{{ animatedCoordinatesCount }}</strong>
      </article>
    </section>

    <section class="locations-workspace">
      <div class="locations-list-panel">
        <div class="locations-list-panel__toolbar">
          <label class="locations-search">
            <Search :size="16" />
            <InputText v-model="search" :placeholder="`Szukaj ${getLocationKindLabel()} po nazwie lub adresie`" />
          </label>
        </div>

        <div v-if="isLoading" class="locations-state">
          <span>Ładowanie lokalizacji...</span>
        </div>

        <div v-else-if="filteredLocations.length === 0" class="locations-state">
          <Warehouse v-if="isWarehouse" :size="28" />
          <Factory v-else :size="28" />
          <strong>Brak lokalizacji.</strong>
          <span>Dodaj pierwszą pozycję, aby korzystać z niej w systemie.</span>
        </div>

        <div v-else class="locations-grid">
          <article
            v-for="location in filteredLocations"
            :key="location.id"
            class="location-card"
            :class="{ 'is-selected': selectedLocation?.id === location.id }"
            tabindex="0"
            @click="selectedLocation = location"
            @keydown.enter="selectedLocation = location"
          >
            <div class="location-card__heading">
              <div class="location-card__icon" :class="{ 'is-warehouse': isWarehouse }">
                <Warehouse v-if="isWarehouse" :size="20" />
                <Factory v-else :size="20" />
              </div>
              <div>
                <h2>{{ location.name }}</h2>
                <span>{{ location.shortcut || location.slug }}</span>
              </div>
              <Tag :value="isWarehouse ? 'Magazyn' : 'Produkcja'" :severity="isWarehouse ? 'info' : 'success'" />
            </div>

            <div class="location-card__details">
              <p><MapPin :size="15" />{{ getAddress(location) || 'Brak danych adresowych' }}</p>
              <p v-if="getCoordinates(location)"><Navigation :size="15" />{{ getCoordinates(location) }}</p>
              <p v-else class="is-muted"><Navigation :size="15" />Brak współrzędnych</p>
            </div>
          </article>
        </div>
      </div>

      <aside class="location-details" aria-label="Szczegóły lokalizacji">
        <template v-if="selectedLocation">
          <div class="location-details__hero">
            <div class="location-details__icon" :class="{ 'is-warehouse': isWarehouse }">
              <Warehouse v-if="isWarehouse" :size="27" />
              <Factory v-else :size="27" />
            </div>
            <div>
              <Tag :value="isWarehouse ? 'Magazyn' : 'Zakład produkcyjny'" :severity="isWarehouse ? 'info' : 'success'" />
              <h2>{{ selectedLocation.name }}</h2>
              <span>{{ selectedLocation.shortcut || selectedLocation.slug }}</span>
            </div>
          </div>

          <section class="location-details__section">
            <h3>Adres</h3>
            <p class="location-details__row">
              <MapPin :size="16" />
              <span>{{ getAddress(selectedLocation) || 'Brak danych adresowych' }}</span>
            </p>
          </section>

          <section class="location-details__section">
            <h3>Pozycja</h3>
            <p class="location-details__row">
              <Navigation :size="16" />
              <span>{{ getCoordinates(selectedLocation) || 'Współrzędne nie zostały uzupełnione' }}</span>
            </p>
          </section>

          <dl class="location-details__meta">
            <div><dt>Slug</dt><dd>{{ selectedLocation.slug }}</dd></div>
            <div><dt>Aktualizacja</dt><dd>{{ formatDate(selectedLocation.updatedAt) }}</dd></div>
          </dl>

          <div class="location-details__actions">
            <Button type="button" label="Edytuj" severity="secondary" outlined @click="openEditDialog(selectedLocation)">
              <template #icon><Pencil :size="15" /></template>
            </Button>
            <Button type="button" label="Pokaż na mapie" severity="secondary" outlined @click="locationMapVisible = true">
              <template #icon><Map :size="15" /></template>
            </Button>
            <Button type="button" label="Usuń" severity="danger" outlined @click="confirmDeleteLocation(selectedLocation)">
              <template #icon><Power :size="15" /></template>
            </Button>
          </div>
        </template>

        <div v-else class="location-details__empty">
          <MapPin :size="26" />
          <span>Wybierz lokalizację z listy.</span>
        </div>
      </aside>
    </section>

    <LocationFormDialog
      v-model:visible="dialogVisible"
      :location="editedLocation"
      :location-kind="activeLocationKind"
      :saving="isSaving"
      @save="saveLocation"
    />

    <LocationMapDialog
      v-model:visible="locationMapVisible"
      :location="selectedLocation"
      :location-kind="activeLocationKind"
    />
  </main>
</template>

<style scoped>
.locations-admin {
  min-width: 0;
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: #f6f8fb;
}

.locations-admin__header,
.locations-admin__header-actions,
.locations-admin__context,
.location-card__heading,
.location-card__details p,
.location-details__hero,
.location-details__row,
.location-details__actions {
  display: flex;
  align-items: center;
}

.locations-admin__header {
  justify-content: space-between;
  gap: 16px;
}

.locations-admin__header p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.locations-admin__header h1 {
  margin: 0;
  color: #13213a;
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}

.locations-admin__header span {
  display: block;
  margin-top: 7px;
  color: var(--app-text-muted);
  font-size: 0.9rem;
}

.locations-admin__header-actions {
  flex-wrap: wrap;
  gap: 10px;
}

.locations-admin__context {
  gap: 11px;
  border: 1px solid #dbe4fa;
  border-radius: 8px;
  padding: 13px 15px;
  background: #f6f8ff;
  color: var(--app-primary);
}

.locations-admin__context.is-warehouse {
  border-color: #dcebf4;
  background: #f4faff;
  color: #1575a7;
}

.locations-admin__context strong,
.locations-admin__context span {
  display: block;
}

.locations-admin__context strong {
  color: #23324b;
  font-size: 0.88rem;
}

.locations-admin__context span {
  margin-top: 2px;
  color: #6c7b91;
  font-size: 0.78rem;
}

.locations-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.locations-metrics article {
  min-height: 94px;
  display: grid;
  gap: 7px;
  align-content: center;
  border: 1px solid #e4e9f2;
  border-radius: 8px;
  padding: 15px;
  background: #fff;
}

.locations-metrics svg {
  color: var(--app-primary);
}

.locations-metrics span {
  color: #65738a;
  font-size: 0.79rem;
  font-weight: 750;
}

.locations-metrics strong {
  color: #121926;
  font-size: 1.42rem;
}

.locations-workspace {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  gap: 18px;
}

.locations-list-panel,
.location-details {
  min-width: 0;
  border: 1px solid #e4e9f2;
  border-radius: 8px;
  background: #fff;
}

.locations-list-panel {
  overflow: hidden;
}

.locations-list-panel__toolbar {
  padding: 14px;
  border-bottom: 1px solid #e4e9f2;
}

.locations-search {
  position: relative;
  display: block;
}

.locations-search svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: #7c8ba1;
}

.locations-search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 38px;
}

.locations-grid {
  max-height: calc(100vh - 425px);
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 14px;
  overflow: hidden auto;
  padding: 14px;
}

.location-card {
  min-width: 0;
  display: grid;
  gap: 16px;
  border: 1px solid #e4e9f2;
  border-radius: 8px;
  padding: 14px;
  background: #fff;
  cursor: pointer;
  outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.location-card:hover,
.location-card:focus-visible,
.location-card.is-selected {
  border-color: #bac9dd;
  box-shadow: 0 10px 24px rgba(31, 45, 61, 0.08);
}

.location-card.is-selected {
  box-shadow: inset 3px 0 0 var(--app-primary), 0 10px 24px rgba(31, 45, 61, 0.08);
}

.location-card__heading {
  min-width: 0;
  gap: 10px;
}

.location-card__icon,
.location-details__icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 8px;
  background: #eef0ff;
  color: var(--app-primary);
}

.location-card__icon {
  width: 42px;
  height: 42px;
}

.location-card__icon.is-warehouse,
.location-details__icon.is-warehouse {
  background: #e8f6fd;
  color: #1575a7;
}

.location-card__heading > div:nth-child(2) {
  min-width: 0;
  flex: 1 1 auto;
}

.location-card__heading h2 {
  margin: 0;
  overflow: hidden;
  color: #172033;
  font-size: 0.97rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.location-card__heading span {
  display: block;
  margin-top: 4px;
  overflow: hidden;
  color: #76869e;
  font-size: 0.74rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.location-card__heading :deep(.p-tag),
.location-details__hero :deep(.p-tag) {
  width: fit-content;
  display: inline-flex;
  align-self: flex-start;
  font-size: 0.64rem;
  font-weight: 800;
}

.location-card__details {
  display: grid;
  gap: 9px;
}

.location-card__details p {
  min-width: 0;
  gap: 7px;
  margin: 0;
  color: #4d5e76;
  font-size: 0.78rem;
  font-weight: 650;
}

.location-card__details p.is-muted {
  color: #8a99ad;
}

.location-card__details svg {
  flex: 0 0 auto;
  color: #8b9ab0;
}

.locations-state,
.location-details__empty {
  min-height: 310px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 9px;
  color: #7c8ba1;
  font-size: 0.83rem;
  font-weight: 650;
  text-align: center;
}

.locations-state strong {
  color: #43516a;
  font-size: 0.94rem;
}

.location-details {
  display: grid;
  gap: 18px;
  align-content: start;
  padding: 16px;
}

.location-details__hero {
  align-items: flex-start;
  gap: 12px;
}

.location-details__icon {
  width: 58px;
  height: 58px;
}

.location-details__hero h2 {
  margin: 6px 0 0;
  color: #172033;
  font-size: 1.1rem;
}

.location-details__hero span {
  display: block;
  margin-top: 4px;
  color: #75859b;
  font-size: 0.78rem;
  font-weight: 700;
}

.location-details__section {
  border-top: 1px solid #e7ecf3;
  padding-top: 15px;
}

.location-details__section h3 {
  margin: 0 0 9px;
  color: #34435c;
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
}

.location-details__row {
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  color: #607089;
  font-size: 0.84rem;
  font-weight: 650;
  line-height: 1.45;
}

.location-details__row svg {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--app-primary);
}

.location-details__meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.location-details__meta div {
  min-width: 0;
  border: 1px solid #e4eaf3;
  border-radius: 7px;
  padding: 9px;
  background: #f9fafc;
}

.location-details__meta dt {
  color: #77879d;
  font-size: 0.68rem;
  font-weight: 800;
}

.location-details__meta dd {
  margin: 4px 0 0;
  overflow: hidden;
  color: #34435c;
  font-size: 0.76rem;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.location-details__actions {
  flex-wrap: nowrap;
  gap: 9px;
}

.location-details__actions :deep(.p-button) {
  white-space: nowrap;
}

@media (max-width: 1080px) {
  .locations-workspace {
    grid-template-columns: 1fr;
  }

  .locations-grid {
    max-height: none;
  }
}

@media (max-width: 760px) {
  .locations-admin {
    padding: 18px;
  }

  .locations-admin__header {
    align-items: stretch;
    flex-direction: column;
  }

  .locations-metrics {
    grid-template-columns: 1fr;
  }
}
</style>
