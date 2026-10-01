<script setup lang="ts">
import { computed } from 'vue'
import Dialog from 'primevue/dialog'

import type {
  LocationKind,
  LocationResponse,
} from '@/types/locations/responses/locations.response.types'
import LocationsMap from '@/pages/admin/components/shared/maps/LocationsMap.vue'
import { toCompanyLocationMapPoint } from './locationsMap.utils'

const props = defineProps<{
  visible: boolean
  location: LocationResponse | null
  locationKind: LocationKind
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const points = computed(() =>
  props.location ? [toCompanyLocationMapPoint(props.location, props.locationKind)] : [],
)
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    maximizable
    class="location-map-dialog"
    :header="location?.name || 'Mapa lokalizacji'"
    :style="{ width: '100vw', height: '100vh', maxHeight: '100vh', margin: 0 }"
    :content-style="{ height: 'calc(100vh - 62px)', padding: '0' }"
    @update:visible="emit('update:visible', $event)"
  >
    <LocationsMap
      v-if="visible"
      :points="points"
      :focused-point-id="points[0]?.id"
    />
  </Dialog>
</template>

<style scoped>
:deep(.p-dialog-header) {
  min-height: 62px;
  padding: 0 20px;
  border-bottom: 1px solid #e4eaf3;
}

:deep(.p-dialog-content) {
  overflow: hidden;
}
</style>
