<script setup lang="ts">
import CompanyLocationsMap from './CompanyLocationsMap.vue'
import { useCompanyLocationsMapData } from './composables/useCompanyLocationsMapData'

const { isLoading, points } = useCompanyLocationsMapData()
</script>

<template>
  <main class="locations-map-page">
    <CompanyLocationsMap :points="points" :is-loading="isLoading" />
  </main>
</template>

<style scoped>
.locations-map-page {
  position: relative;
  min-width: 0;
  height: 100vh;
}

</style>
