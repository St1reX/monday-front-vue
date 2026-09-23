<script setup lang="ts">
import CompanyLocationsMap from './CompanyLocationsMap.vue'
import { useCompanyLocationsMapData } from './composables/useCompanyLocationsMapData'

const { isLoading, points } = useCompanyLocationsMapData()
</script>

<template>
  <main class="locations-map-page">
    <CompanyLocationsMap :points="points" />
    <div v-if="isLoading" class="locations-map-page__loading">Ładowanie lokalizacji…</div>
  </main>
</template>

<style scoped>
.locations-map-page {
  position: relative;
  min-width: 0;
  height: 100vh;
}

.locations-map-page__loading {
  position: absolute;
  top: 18px;
  left: 50%;
  transform: translateX(-50%);
  border: 1px solid #dce4ef;
  border-radius: 999px;
  padding: 7px 12px;
  background: rgba(255, 255, 255, 0.94);
  color: #607089;
  font-size: 0.76rem;
  font-weight: 750;
  box-shadow: 0 4px 16px rgba(31, 45, 61, 0.1);
}
</style>
