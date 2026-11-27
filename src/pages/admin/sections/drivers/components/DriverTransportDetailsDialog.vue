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
      ]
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
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(900px, 96vw)' }"
  >
    <div class="driver-detail" :aria-busy="loading">
      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
      <template v-if="transport">
        <form
          v-if="canManage"
          class="driver-status-form"
          @submit.prevent="
            canSaveStatus &&
            emit('saveStatus', {
              status: editedStatus,
              driverId: requiresDriver ? editedDriverId : null,
            })
          "
        >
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
        <div class="drivers-actions">
          <Tag :value="transport.status.label" :style="getStatusStyle(transport.status)" /><Tag
            :value="
              driverTransportSourceOptions.find((option) => option.value === transport?.source)
                ?.label
            "
            severity="secondary"
          />
        </div>
        <dl class="driver-detail-grid">
          <div>
            <dt>Dział</dt>
            <dd>{{ transport.department?.name ?? 'Bez przypisanego działu' }}</dd>
          </div>
          <div>
            <dt>Kierowca</dt>
            <dd>{{ transport.driver?.username ?? 'Nieprzypisany' }}</dd>
          </div>
          <div>
            <dt>Odbiór</dt>
            <dd>{{ pickup?.name ?? '—' }}</dd>
            <p class="driver-secondary">
              {{
                [pickup?.street, pickup?.buildingNumber, pickup?.postalCode, pickup?.city]
                  .filter(Boolean)
                  .join(' ')
              }}
            </p>
          </div>
          <div>
            <dt>Dostawa</dt>
            <dd>{{ delivery?.name ?? '—' }}</dd>
            <p class="driver-secondary">
              {{
                [delivery?.street, delivery?.buildingNumber, delivery?.postalCode, delivery?.city]
                  .filter(Boolean)
                  .join(' ')
              }}
            </p>
          </div>
          <div>
            <dt>Waga ładunku</dt>
            <dd>
              {{
                transport.weightKg === null
                  ? 'Nie podano'
                  : formatWeight(transport.weightKg, { unit: 'kg' })
              }}
            </dd>
          </div>
          <div>
            <dt>Zlecił</dt>
            <dd>{{ transport.creator?.username ?? 'Automat' }}</dd>
          </div>
          <div v-for="step in timeline" :key="step.label">
            <dt>{{ step.label }}</dt>
            <dd>{{ formatDateTime(step.date) }}</dd>
          </div>
        </dl>
        <p v-if="transport.notes" class="driver-notes">{{ transport.notes }}</p>
        <DataTable
          v-if="transport.pallets.length"
          :value="transport.pallets"
          data-key="id"
          scrollable
        >
          <Column field="name" header="Paleta / skrzynia" /><Column field="type" header="Typ" />
          <Column header="Waga w transporcie"
            ><template #body="{ data }">{{
              data.weightKg === null ? '—' : formatWeight(data.weightKg, { unit: 'kg' })
            }}</template></Column
          >
          <Column header="Status"
            ><template #body="{ data }"
              ><Tag :value="data.status.label" :style="getStatusStyle(data.status)" /></template
          ></Column>
        </DataTable>
        <p v-else class="driver-secondary">Ręczne zlecenie bez przypisanych palet.</p>
      </template>
      <div v-else-if="loading" class="drivers-state">Ładowanie szczegółów…</div>
    </div>
  </Dialog>
</template>

<style scoped>
.driver-status-form,
.driver-status-form label {
  display: grid;
  gap: 8px;
}
.driver-status-form {
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--app-border);
}
.driver-status-form small {
  color: var(--app-text-muted);
}
</style>
