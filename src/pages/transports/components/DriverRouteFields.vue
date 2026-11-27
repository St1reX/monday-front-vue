<script setup lang="ts">
import { computed } from 'vue'
import Select from 'primevue/select'
import type { DriverLocationOption } from '@/types/drivers/drivers.types'

const props = defineProps<{
  locations: DriverLocationOption[]
  disabled?: boolean
  loading?: boolean
  pickupDisabled?: boolean
}>()
const pickupWarehouseId = defineModel<number | null>('pickupWarehouseId', { required: true })
const pickupProductionSiteId = defineModel<number | null>('pickupProductionSiteId', {
  required: true,
})
const deliveryWarehouseId = defineModel<number | null>('deliveryWarehouseId', { required: true })
const deliveryProductionSiteId = defineModel<number | null>('deliveryProductionSiteId', {
  required: true,
})

const pickup = computed(
  () =>
    props.locations.find((location) =>
      location.kind === 'warehouse'
        ? location.id === pickupWarehouseId.value
        : location.id === pickupProductionSiteId.value,
    ) ?? null,
)
const delivery = computed(
  () =>
    props.locations.find((location) =>
      location.kind === 'warehouse'
        ? location.id === deliveryWarehouseId.value
        : location.id === deliveryProductionSiteId.value,
    ) ?? null,
)
const deliveryOptions = computed(() =>
  props.locations.filter(
    (location) => location.kind !== pickup.value?.kind || location.id !== pickup.value?.id,
  ),
)

function selectPickup(location: DriverLocationOption | null): void {
  pickupWarehouseId.value = location?.kind === 'warehouse' ? location.id : null
  pickupProductionSiteId.value = location?.kind === 'production-site' ? location.id : null
  if (location && location.kind === delivery.value?.kind && location.id === delivery.value?.id)
    selectDelivery(null)
}
function selectDelivery(location: DriverLocationOption | null): void {
  deliveryWarehouseId.value = location?.kind === 'warehouse' ? location.id : null
  deliveryProductionSiteId.value = location?.kind === 'production-site' ? location.id : null
}
</script>

<template>
  <div class="driver-form-grid">
    <label>
      <span>Skąd odebrać</span>
      <Select
        :model-value="pickup"
        :options="locations"
        option-label="label"
        filter
        placeholder="Wybierz lokalizację"
        :disabled="disabled || pickupDisabled"
        :loading="loading"
        fluid
        @update:model-value="selectPickup"
      />
    </label>
    <label>
      <span>Dokąd dostarczyć</span>
      <Select
        :model-value="delivery"
        :options="deliveryOptions"
        option-label="label"
        filter
        placeholder="Wybierz lokalizację"
        :disabled="disabled"
        :loading="loading"
        fluid
        @update:model-value="selectDelivery"
      />
    </label>
  </div>
</template>

<style scoped>
.driver-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.driver-form-grid label {
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
@media (max-width: 640px) {
  .driver-form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
