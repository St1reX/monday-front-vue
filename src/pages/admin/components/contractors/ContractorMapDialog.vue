<script setup lang="ts">
import { computed } from 'vue'
import Dialog from 'primevue/dialog'

import CompanyLocationsMap from '@/pages/admin/components/locations/maps/CompanyLocationsMap.vue'
import type { Contractor } from '@/types/contractors/responses/contractors.response.types'

const props = defineProps<{
  visible: boolean
  contractor: Contractor | null
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const points = computed(() => {
  if (!props.contractor) return []

  const address = [
    [props.contractor.street, props.contractor.buildingNumber].filter(Boolean).join(' '),
    [props.contractor.postalCode, props.contractor.city].filter(Boolean).join(' '),
    props.contractor.country,
  ]
    .filter(Boolean)
    .join(', ')

  return [{
    id: `contractor-${props.contractor.id}`,
    label: props.contractor.name,
    kind: 'contractor' as const,
    latitude: props.contractor.latitude,
    longitude: props.contractor.longitude,
    address: address || null,
  }]
})
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    maximizable
    class="contractor-map-dialog"
    :header="contractor?.name || 'Mapa kontrahenta'"
    :style="{ width: '100vw', height: '100vh', maxHeight: '100vh', margin: 0 }"
    :content-style="{ height: 'calc(100vh - 62px)', padding: '0' }"
    @update:visible="emit('update:visible', $event)"
  >
    <CompanyLocationsMap
      v-if="visible"
      :points="points"
      :focused-point-id="points[0]?.id"
      :show-coordinates="false"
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
