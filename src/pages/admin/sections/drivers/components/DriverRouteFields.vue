<script setup lang="ts">
import { watch } from 'vue'
import Select from 'primevue/select'
import type { DriverLocationOption } from '@/utils/drivers/driverLocations'

defineProps<{ locations: DriverLocationOption[]; disabled?: boolean; loading?: boolean }>()
const pickup = defineModel<string | null>('pickup', { required: true })
const delivery = defineModel<string | null>('delivery', { required: true })
watch(pickup, (value) => {
  if (value !== null && delivery.value === value) delivery.value = null
})
</script>

<template>
  <div class="driver-form-grid">
    <label
      ><span>Skąd odebrać</span
      ><Select
        v-model="pickup"
        :options="locations"
        option-label="label"
        option-value="key"
        filter
        placeholder="Wybierz lokalizację"
        :disabled="disabled"
        :loading="loading"
        fluid
    /></label>
    <label
      ><span>Dokąd dostarczyć</span
      ><Select
        v-model="delivery"
        :options="locations.filter((location) => location.key !== pickup)"
        option-label="label"
        option-value="key"
        filter
        placeholder="Wybierz lokalizację"
        :disabled="disabled"
        :loading="loading"
        fluid
    /></label>
  </div>
</template>
