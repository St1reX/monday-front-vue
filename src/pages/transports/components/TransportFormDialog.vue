<script setup lang="ts">
import { Send, RefreshCw } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'

import DriverRouteFields from './DriverRouteFields.vue'
import DriverTransportPalletPicker from '@/components/transports/DriverTransportPalletPicker.vue'
import DriverTransportCargoTable from '@/components/transports/DriverTransportCargoTable.vue'
import { useManualTransportForm } from '@/components/transports/composables/useManualTransportForm'
import { driverTransportTypeOptions, driverTransportTypes } from '@/constants/drivers/drivers.const'
import type { DriverTransportType } from '@/types/drivers/drivers.types'
import type { ManualDriverTransportInput } from '@/types/drivers/requests/drivers.request.types'

const props = defineProps<{
  visible: boolean
  saving: boolean
  error: string
  initialType: DriverTransportType
}>()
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
  optionsLoading,
  cargoLoading,
  optionsError,
  cargoError,
  availabilityChanged,
  refreshAvailability,
  buildInput,
} = useManualTransportForm(props)
</script>

<template>
  <Dialog
    :visible="visible"
    header="Zleć transport"
    modal
    :draggable="false"
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(720px, calc(100vw - 24px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="transport-form" @submit.prevent="canSave && emit('save', buildInput())">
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
      <label
        ><span>Co chcesz przewieźć?</span>
        <Select
          v-model="form.type"
          :options="driverTransportTypeOptions"
          option-label="label"
          option-value="value"
          :disabled="saving"
          fluid
        />
      </label>
      <section v-if="form.type === driverTransportTypes.container" aria-label="Zamówienia, działy i palety">
        <DriverTransportPalletPicker
          v-model:pallet-ids="form.palletIds"
          :orders="orders"
          :loading="optionsLoading"
          :disabled="saving || optionsLoading"
        />
      </section>
      <label v-else-if="form.type === driverTransportTypes.cut_parts"
        ><span>Laser</span>
        <Select
          v-model="form.laserId"
          :options="laserOptions"
          option-label="label"
          option-value="id"
          filter
          placeholder="Wybierz laser"
          :loading="optionsLoading"
          :disabled="saving || optionsLoading"
          fluid
        />
        <small
          >Zabierzemy wszystkie dostępne wycięte pozycje zamówień i braki z tego lasera. Miejsce
          odbioru ustawimy automatycznie.</small
        >
      </label>
      <label v-else-if="form.type === driverTransportTypes.finished_shortages"
        ><span>Dział</span>
        <Select
          v-model="form.departmentId"
          :options="departments"
          option-label="name"
          option-value="id"
          filter
          placeholder="Wybierz dział"
          :loading="optionsLoading"
          :disabled="saving || optionsLoading"
          fluid
        />
        <small>Zabierzemy wszystkie dostępne gotowe braki z wybranego działu.</small>
      </label>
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
      <section
        v-if="form.type !== driverTransportTypes.custom"
        class="transport-form__cargo"
        aria-label="Podsumowanie ładunku"
      >
        <header>
          <div>
            <h3>Ładunek do przewiezienia</h3>
            <small v-if="cargoQuery || form.type === driverTransportTypes.container"
              >{{ cargo.length }} pozycji · {{ totalQuantity }} szt.</small
            >
          </div>
          <Button
            type="button"
            label="Odśwież"
            severity="secondary"
            text
            :loading="cargoLoading || optionsLoading"
            :disabled="saving"
            @click="refreshAvailability"
          >
            <template #icon><RefreshCw :size="15" /></template>
          </Button>
        </header>
        <Message v-if="availabilityChanged" severity="warn" :closable="false"
          >Dostępność ładunku zmieniła się. Sprawdź aktualne podsumowanie przed zapisaniem.</Message
        >
        <DriverTransportCargoTable
          v-if="cargoQuery || (form.type === driverTransportTypes.container && cargo.length > 0)"
          :cargo="cargo"
          :loading="cargoLoading"
        />
        <p v-else>
          {{
            form.type === driverTransportTypes.container
              ? 'Zaznacz palety lub skrzynie na liście powyżej.'
              : form.type === driverTransportTypes.cut_parts
                ? 'Wybierz laser, aby zobaczyć dostępny ładunek.'
                : 'Wybierz dział, aby zobaczyć dostępny ładunek.'
          }}
        </p>
      </section>
      <label
        ><span>{{
          form.type === driverTransportTypes.custom ? 'Co przewieźć? (wymagane)' : 'Uwagi dla kierowcy (opcjonalnie)'
        }}</span>
        <Textarea
          v-model="form.notes"
          rows="3"
          auto-resize
          :required="form.type === driverTransportTypes.custom"
          :maxlength="5000"
          :disabled="saving"
          :placeholder="
            form.type === driverTransportTypes.custom
              ? 'Np. kanapa do biura — odbiór przy bramie.'
              : 'Np. ładunek czeka przy bramie.'
          "
          fluid
        />
      </label>
      <footer>
        <Button
          type="button"
          label="Wróć"
          severity="secondary"
          outlined
          :disabled="saving"
          @click="emit('update:visible', false)"
        />
        <Button type="submit" label="Zleć transport" :loading="saving" :disabled="!canSave"
          ><template #icon><Send :size="17" /></template
        ></Button>
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.transport-form {
  display: grid;
  gap: 18px;
}
.transport-form label {
  display: grid;
  gap: 7px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}
.transport-form small {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 400;
  line-height: 1.5;
}
.transport-form__cargo {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}
.transport-form__cargo header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.transport-form h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 0.88rem;
}
.transport-form__cargo p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.82rem;
}
.transport-form footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
