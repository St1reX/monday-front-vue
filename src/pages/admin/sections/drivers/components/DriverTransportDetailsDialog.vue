<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'
import Message from 'primevue/message'
import { formatDateTime } from '@/utils/date/formatDate'
import { formatWeight } from '@/utils/formatting/numberUtils'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import { driverTransportSourceOptions } from '@/constants/drivers/drivers.const'
import type {
  DriverTransport,
  DriverTransportUser,
} from '@/types/drivers/responses/drivers.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { DriverTransportStatusInput } from '@/types/drivers/requests/drivers.request.types'

const props = defineProps<{
  transport: DriverTransport | null
  loading: boolean
  error: string
  canManage: boolean
  statuses: StatusResponse[]
  drivers: DriverTransportUser[]
  saving: boolean
  saveError: string
  optionsLoading: boolean
  optionsError: string
}>()
const emit = defineEmits<{ saveStatus: [input: DriverTransportStatusInput] }>()
const visible = defineModel<boolean>('visible', { required: true })
const editedStatus = ref('')
const editedDriverId = ref<number | null>(null)
watch(
  [
    () => props.transport?.id,
    () => props.transport?.status.code,
    () => props.transport?.driverId,
    visible,
  ],
  () => {
    editedStatus.value = props.transport?.status.code ?? ''
    editedDriverId.value = props.transport?.driverId ?? null
  },
  { immediate: true },
)
const requiresDriver = computed(() =>
  ['accepted', 'picked_up', 'delivered'].includes(editedStatus.value),
)
const canSaveStatus = computed(
  () =>
    props.canManage &&
    !props.loading &&
    !props.error &&
    !props.saving &&
    !props.optionsLoading &&
    !props.optionsError &&
    Boolean(editedStatus.value) &&
    (!requiresDriver.value || editedDriverId.value !== null) &&
    (editedStatus.value !== props.transport?.status.code ||
      (requiresDriver.value && editedDriverId.value !== props.transport?.driverId)),
)
const timeline = computed(() =>
  props.transport
    ? [
        { label: 'Utworzono', date: props.transport.createdAt },
        { label: 'Przyjęto', date: props.transport.acceptedAt },
        { label: 'Odebrano', date: props.transport.pickedUpAt },
        { label: 'Dostarczono', date: props.transport.deliveredAt },
        { label: 'Ostatnia aktualizacja', date: props.transport.updatedAt },
      ].filter((step) => step.date !== null)
    : [],
)
const pickup = computed(
  () => props.transport?.pickupWarehouse ?? props.transport?.pickupProductionSite,
)
const delivery = computed(
  () => props.transport?.deliveryWarehouse ?? props.transport?.deliveryProductionSite,
)
</script>

<template>
  <Dialog
    v-model:visible="visible"
    :header="transport ? `Transport #${transport.id}` : 'Szczegóły transportu'"
    modal
    :draggable="false"
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(760px, calc(100vw - 24px))' }"
  >
    <div class="transport-details" :aria-busy="loading">
      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
      <template v-if="transport">
        <header class="transport-details__header">
          <div class="transport-details__route">
            <span>Trasa transportu</span>
            <strong>{{ pickup?.name ?? '—' }} → {{ delivery?.name ?? '—' }}</strong>
          </div>
          <Tag :value="transport.status.label" :style="getStatusStyle(transport.status)" />
        </header>

        <section class="transport-details__grid" aria-label="Podstawowe informacje">
          <div>
            <span>Dział</span
            ><strong>{{ transport.department?.name ?? 'Bez przypisanego działu' }}</strong>
          </div>
          <div>
            <span>Kierowca</span
            ><strong>{{ transport.driver?.username ?? 'Nieprzypisany' }}</strong>
          </div>
          <div>
            <span>Odbiór</span>
            <strong>{{ pickup?.name ?? '—' }}</strong>
            <small>{{
              [pickup?.street, pickup?.buildingNumber, pickup?.postalCode, pickup?.city]
                .filter(Boolean)
                .join(' ')
            }}</small>
          </div>
          <div>
            <span>Dostawa</span>
            <strong>{{ delivery?.name ?? '—' }}</strong>
            <small>{{
              [delivery?.street, delivery?.buildingNumber, delivery?.postalCode, delivery?.city]
                .filter(Boolean)
                .join(' ')
            }}</small>
          </div>
          <div>
            <span>Waga ładunku</span
            ><strong>{{
              transport.weightKg === null
                ? 'Nie podano'
                : formatWeight(transport.weightKg, { unit: 'kg' })
            }}</strong>
          </div>
          <div>
            <span>Źródło</span
            ><strong>{{
              driverTransportSourceOptions.find((option) => option.value === transport?.source)
                ?.label
            }}</strong>
          </div>
          <div>
            <span>Zlecił</span><strong>{{ transport.creator?.username ?? 'Automat' }}</strong>
          </div>
          <div>
            <span>Palety / skrzynie</span><strong>{{ transport.pallets.length }}</strong>
          </div>
        </section>

        <section
          v-if="transport.notes"
          class="transport-details__section"
          aria-label="Opis zlecenia"
        >
          <h3>Opis zlecenia</h3>
          <p class="transport-details__notes">{{ transport.notes }}</p>
        </section>

        <section class="transport-details__timeline" aria-label="Historia transportu">
          <h3>Historia</h3>
          <div v-for="step in timeline" :key="step.label">
            <span>{{ step.label }}</span>
            <strong>{{ formatDateTime(step.date) }}</strong>
          </div>
        </section>

        <section
          v-if="transport.pallets.length"
          class="transport-details__section"
          aria-label="Palety i skrzynie"
        >
          <h3>Palety / skrzynie</h3>
          <DataTable :value="transport.pallets" data-key="id" scrollable>
            <Column field="name" header="Paleta / skrzynia" />
            <Column field="type" header="Typ" />
            <Column header="Waga w transporcie">
              <template #body="{ data }">{{
                data.weightKg === null ? '—' : formatWeight(data.weightKg, { unit: 'kg' })
              }}</template>
            </Column>
            <Column header="Status">
              <template #body="{ data }"
                ><Tag :value="data.status.label" :style="getStatusStyle(data.status)"
              /></template>
            </Column>
          </DataTable>
        </section>
        <form
          v-if="canManage"
          class="transport-details__status-form"
          @submit.prevent="
            canSaveStatus &&
            emit('saveStatus', {
              status: editedStatus,
              driverId: requiresDriver ? editedDriverId : null,
            })
          "
        >
          <h3>Zmiana statusu</h3>
          <Message v-if="saveError || optionsError" severity="error" :closable="false">{{
            saveError || optionsError
          }}</Message>
          <label>
            <span>Status transportu</span>
            <Select
              v-model="editedStatus"
              :options="statuses"
              option-label="label"
              option-value="code"
              :disabled="saving || loading || optionsLoading"
              fluid
            />
          </label>
          <label v-if="requiresDriver">
            <span>Kierowca</span>
            <Select
              v-model="editedDriverId"
              :options="drivers"
              option-label="username"
              option-value="id"
              :disabled="saving || loading"
              placeholder="Wybierz kierowcę"
              filter
              fluid
            />
          </label>
          <small
            >Zmiana statusu aktualizuje również daty realizacji i statusy przypisanych palet.
            Anulowanie jest możliwe przed odbiorem.</small
          >
          <Button
            type="submit"
            label="Zapisz status"
            :loading="saving"
            :disabled="!canSaveStatus"
          />
        </form>
      </template>
      <div v-else-if="loading" class="transport-details__loading">Ładowanie szczegółów…</div>
    </div>
  </Dialog>
</template>

<style scoped>
.transport-details {
  display: grid;
  gap: 22px;
}
.transport-details__header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 16px;
}
.transport-details__route {
  display: grid;
  min-width: 0;
  gap: 3px;
}
.transport-details__route strong {
  color: var(--app-text);
  font-size: 1rem;
  overflow-wrap: anywhere;
}
.transport-details__route span,
.transport-details__grid span,
.transport-details__timeline span,
.transport-details__status-form label > span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 800;
}
.transport-details__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.transport-details__grid > div,
.transport-details__timeline > div {
  display: grid;
  gap: 3px;
  padding: 11px 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface-soft);
}
.transport-details__grid strong,
.transport-details__timeline strong {
  color: var(--app-text);
  font-size: 0.86rem;
  overflow-wrap: anywhere;
}
.transport-details__section,
.transport-details__timeline,
.transport-details__status-form,
.transport-details__status-form label {
  display: grid;
  gap: 9px;
  min-width: 0;
}
.transport-details h3 {
  margin: 0;
  color: var(--app-text);
  font-size: 0.9rem;
}
.transport-details small,
.transport-details__loading {
  color: var(--app-text-muted);
  font-size: 0.75rem;
}
.transport-details__notes {
  margin: 0;
  color: var(--app-text);
  font-size: 0.86rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.transport-details__status-form {
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid var(--app-border);
}
.transport-details__status-form > :deep(.p-button) {
  justify-self: end;
}
@media (max-width: 520px) {
  .transport-details__grid {
    grid-template-columns: 1fr;
  }
  .transport-details__header {
    flex-wrap: wrap;
  }
}
</style>
