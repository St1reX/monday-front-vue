<script setup lang="ts">
import LocationsMap from '@/pages/admin/sections/shared/maps/LocationsMap.vue'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useCompanyLocationsMapData } from './composables/useCompanyLocationsMapData'

const { isLoading, points } = useCompanyLocationsMapData()
</script>

<template>
  <main class="locations-map-page">
    <AdminSectionHeader
      eyebrow="Struktura firmy"
      title="Mapa oddziałów"
      description="Lokalizacje zakładów produkcyjnych i magazynów."
    />
    <LocationsMap :points="points" :is-loading="isLoading" />
  </main>
</template>

<style scoped>
.locations-map-page {
  position: relative;
  min-width: 0;
  min-height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}

.locations-map-page :deep(.locations-map) {
  overflow: hidden;
  border-radius: var(--app-radius-lg);
}

</style>
