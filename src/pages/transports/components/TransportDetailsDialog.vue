<script setup lang="ts">
import { computed } from 'vue'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import DriverTransportCargoTable from '@/components/transports/DriverTransportCargoTable.vue'
import { driverTransportCargoRows } from '@/components/transports/utils/driverTransportCargoRows'
import { driverTransportTypeLabels } from '@/constants/drivers/drivers.const'
import { formatDateTime } from '@/utils/date/formatDate'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import type { DriverTransport } from '@/types/drivers/responses/drivers.response.types'

const props = defineProps<{ transport: DriverTransport | null; loading: boolean; error: string }>()
const visible = defineModel<boolean>('visible', { required: true })
const cargo = computed(() => (props.transport ? driverTransportCargoRows(props.transport) : []))
</script>

<template>
  <Dialog
    v-model:visible="visible"
    :header="transport ? `Transport #${transport.id}` : 'Szczegóły transportu'"
    modal
    :draggable="false"
    :style="{ width: 'min(760px, calc(100vw - 24px))' }"
  >
    <div class="transport-details" :aria-busy="loading">
      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
      <template v-if="transport">
        <header>
          <div>
            <small>{{ driverTransportTypeLabels[transport.type] }}</small>
            <h3>
              {{ (transport.pickupWarehouse ?? transport.pickupProductionSite)?.name }} →
              {{ (transport.deliveryWarehouse ?? transport.deliveryProductionSite)?.name }}
            </h3>
          </div>
          <Tag :value="transport.status.label" :style="getStatusStyle(transport.status)" />
        </header>
        <dl>
          <div>
            <dt>Zlecił</dt>
            <dd>{{ transport.creator?.username ?? 'Automat' }}</dd>
          </div>
          <div>
            <dt>Kierowca</dt>
            <dd>{{ transport.driver?.username ?? 'Nieprzypisany' }}</dd>
          </div>
          <div>
            <dt>Utworzono</dt>
            <dd>{{ formatDateTime(transport.createdAt) }}</dd>
          </div>
          <div>
            <dt>Ostatnia aktualizacja</dt>
            <dd>{{ formatDateTime(transport.updatedAt) }}</dd>
          </div>
          <div v-if="transport.pickedUpAt">
            <dt>Odebrano</dt>
            <dd>{{ formatDateTime(transport.pickedUpAt) }}</dd>
          </div>
          <div v-if="transport.deliveredAt">
            <dt>Dostarczono</dt>
            <dd>{{ formatDateTime(transport.deliveredAt) }}</dd>
          </div>
        </dl>
        <section v-if="transport.notes">
          <h3>{{ transport.type === 'custom' ? 'Opis ładunku' : 'Uwagi dla kierowcy' }}</h3>
          <p>{{ transport.notes }}</p>
        </section>
        <section v-if="cargo.length">
          <h3>Skład transportu</h3>
          <DriverTransportCargoTable :cargo="cargo" />
        </section>
      </template>
      <p v-else-if="loading">Ładowanie szczegółów…</p>
    </div>
  </Dialog>
</template>

<style scoped>
.transport-details {
  display: grid;
  gap: 20px;
}
.transport-details header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 12px;
}
.transport-details h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 0.92rem;
}
.transport-details small,
.transport-details dt {
  color: var(--app-text-muted);
  font-size: 0.76rem;
}
.transport-details dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}
.transport-details dl div {
  padding: 11px 12px;
  background: var(--app-surface-tinted);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}
.transport-details dd {
  margin: 5px 0 0;
  font-size: 0.86rem;
  color: var(--app-text);
}
.transport-details section {
  display: grid;
  gap: 10px;
  min-width: 0;
}
.transport-details p {
  margin: 0;
  color: var(--app-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.5;
}
@media (max-width: 520px) {
  .transport-details dl {
    grid-template-columns: 1fr;
  }
}
</style>
