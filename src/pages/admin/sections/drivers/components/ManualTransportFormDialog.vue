<script setup lang="ts">
import { computed } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'

import DriverRouteFields from '@/pages/transports/components/DriverRouteFields.vue'
import DriverTransportPalletPicker from '@/components/transports/DriverTransportPalletPicker.vue'
import DriverTransportCargoTable from '@/components/transports/DriverTransportCargoTable.vue'
import { useManualTransportForm } from '@/components/transports/composables/useManualTransportForm'
import { driverTransportTypeOptions, driverTransportTypes } from '@/constants/drivers/drivers.const'
import { formatWeight } from '@/utils/formatting/numberUtils'
import type { ManualDriverTransportInput } from '@/types/drivers/requests/drivers.request.types'

const props = defineProps<{ visible: boolean; saving: boolean; error: string }>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  save: [input: ManualDriverTransportInput]
}>()
const {
  form,
  orders,
  laserOptions,
  departments,
  locations,
  cargo,
  cargoQuery,
  canSave,
  totalQuantity,
  totalWeight,
  optionsLoading,
  cargoLoading,
  optionsError,
  cargoError,
  availabilityChanged,
  refreshAvailability,
  buildInput,
} = useManualTransportForm(props)
const palletCount = computed(() => cargo.value.filter((item) => item.kind === 'pallet').length)
</script>

<template>
  <Dialog
    :visible="visible"
    header="Nowe zlecenie przewozu"
    modal
    :draggable="false"
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(850px, 96vw)' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="driver-form" @submit.prevent="canSave && emit('save', buildInput())">
      <Message v-if="error || optionsError || cargoError" severity="error" :closable="false">{{
        error || optionsError || cargoError
      }}</Message>
      <Button
        v-if="optionsError"
        type="button"
        label="Ponów pobieranie opcji"
        severity="secondary"
        outlined
        :disabled="saving"
        @click="refreshAvailability"
      />
      <div class="driver-form-grid">
        <label
          ><span>Typ zlecenia</span
          ><Select
            v-model="form.type"
            :options="driverTransportTypeOptions"
            option-label="label"
            option-value="value"
            :disabled="saving"
            fluid
        /></label>
        <label v-if="form.type === driverTransportTypes.custom"
          ><span>Dział zlecający (opcjonalnie)</span>
          <Select
            v-model="form.departmentId"
            :options="departments"
            option-label="name"
            option-value="id"
            filter
            show-clear
            placeholder="Bez przypisanego działu"
            :loading="optionsLoading"
            :disabled="saving || optionsLoading"
            fluid
          />
        </label>
        <label v-else-if="form.type === driverTransportTypes.cut_parts"
          ><span>Laser źródłowy</span
          ><Select
            v-model="form.laserId"
            :options="laserOptions"
            option-label="label"
            option-value="id"
            filter
            placeholder="Wybierz laser"
            :loading="optionsLoading"
            :disabled="saving || optionsLoading"
            fluid
        /></label>
        <label v-else-if="form.type === driverTransportTypes.finished_shortages"
          ><span>Dział zlecający</span
          ><Select
            v-model="form.departmentId"
            :options="departments"
            option-label="name"
            option-value="id"
            filter
            placeholder="Wybierz dział"
            :loading="optionsLoading"
            :disabled="saving || optionsLoading"
            fluid
        /></label>
      </div>
      <section v-if="form.type === driverTransportTypes.container" aria-label="Zamówienia, działy i palety">
        <DriverTransportPalletPicker
          v-model:pallet-ids="form.palletIds"
          :orders="orders"
          :loading="optionsLoading"
          :disabled="saving || optionsLoading"
        />
      </section>
      <p v-if="form.type !== driverTransportTypes.custom" class="driver-form-help">
        Zaznacz konkretne palety lub skrzynie. Dla formatek i gotowych braków zlecenie obejmie cały
        dostępny ładunek z wybranego lasera lub działu.
      </p>
      <DriverRouteFields
        v-model:pickup-warehouse-id="form.pickupWarehouseId"
        v-model:pickup-production-site-id="form.pickupProductionSiteId"
        v-model:delivery-warehouse-id="form.deliveryWarehouseId"
        v-model:delivery-production-site-id="form.deliveryProductionSiteId"
        :locations="locations"
        :loading="optionsLoading"
        :disabled="saving || optionsLoading"
        :pickup-disabled="form.type === driverTransportTypes.cut_parts"
      />
      <section v-if="form.type !== driverTransportTypes.custom" class="driver-cargo-section">
        <header>
          <div>
            <h3>Skład transportu</h3>
            <p class="driver-secondary">
              {{ cargo.length }} pozycji · {{ totalQuantity }} szt.<template v-if="palletCount">
                · {{ formatWeight(totalWeight, { unit: 'kg' }) }}</template
              >
            </p>
          </div>
          <Button
            type="button"
            label="Odśwież skład"
            severity="secondary"
            outlined
            :loading="cargoLoading || optionsLoading"
            :disabled="saving"
            @click="refreshAvailability"
          />
        </header>
        <Message v-if="availabilityChanged" severity="warn" :closable="false"
          >Dostępność zmieniła się. Sprawdź skład przed zapisaniem.</Message
        >
        <DriverTransportCargoTable
          v-if="cargoQuery || (form.type === driverTransportTypes.container && cargo.length > 0)"
          :cargo="cargo"
          :loading="cargoLoading"
        />
        <p v-else class="driver-secondary">
          {{
            form.type === driverTransportTypes.container
              ? 'Zaznacz palety lub skrzynie na liście powyżej.'
              : 'Wybierz zakres ładunku, aby zobaczyć skład transportu.'
          }}
        </p>
      </section>
      <div class="driver-form-grid">
        <label
          ><span>{{
            form.type === driverTransportTypes.custom ? 'Opis ładunku (wymagany)' : 'Uwagi dla kierowcy (opcjonalnie)'
          }}</span>
          <Textarea
            v-model="form.notes"
            rows="3"
            auto-resize
            :required="form.type === driverTransportTypes.custom"
            :maxlength="5000"
            :disabled="saving"
            fluid
          />
        </label>
        <label v-if="form.type !== driverTransportTypes.container"
          ><span>Waga (kg, opcjonalnie)</span>
          <InputNumber
            v-model="form.weightKg"
            :min="0"
            :max-fraction-digits="3"
            :disabled="saving"
            fluid
          />
        </label>
      </div>
      <footer class="driver-form-footer">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          outlined
          :disabled="saving"
          @click="emit('update:visible', false)"
        />
        <Button type="submit" label="Utwórz zlecenie" :loading="saving" :disabled="!canSave" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.driver-cargo-section {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface-tinted);
}
.driver-cargo-section header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.driver-cargo-section h3 {
  margin: 0 0 4px;
  color: var(--app-text-heading);
  font-size: 0.9rem;
}
</style>
