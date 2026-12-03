<script setup lang="ts">
import { computed } from 'vue'
import { Clock, Eye, Plus, RefreshCw, Truck } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Message from 'primevue/message'

import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import {
  driverTransportSourceOptions,
  driverTransportTypeLabels,
  driverTransportTypes,
  driverTransportSources,
} from '@/constants/drivers/drivers.const'
import { formatDateTime } from '@/utils/date/formatDate'
import { formatWeight } from '@/utils/formatting/numberUtils'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import ManualTransportFormDialog from './components/ManualTransportFormDialog.vue'
import DriverTransportDetailsDialog from './components/DriverTransportDetailsDialog.vue'
import { useAdminDriverTransports } from './composables/useAdminDriverTransports'
import { useDriverFormOptions } from './composables/useDriverFormOptions'

const { departments, optionsError, loadOptions } = useDriverFormOptions()
const {
  canManage,
  isSavingStatus,
  statusSaveError,
  saveTransportStatus,
  canRead,
  canCreate,
  transports,
  drivers,
  driversError,
  loadDrivers,
  statuses,
  statusesLoading,
  statusesError,
  loadStatuses,
  statusFilter,
  sourceFilter,
  departmentFilter,
  driverFilter,
  isLoading,
  hasMore,
  loadError,
  detailsVisible,
  selectedTransport,
  detailsLoading,
  detailsError,
  createDialogVisible,
  isSaving,
  saveError,
  loadTransports,
  selectTransport,
  refresh,
  openCreateDialog,
  saveManualTransport,
} = useAdminDriverTransports()
const animatedTransportsCount = useAnimatedNumber(computed(() => transports.value.length))
const animatedWaitingCount = useAnimatedNumber(
  computed(
    () =>
      transports.value.filter((transport) => !transport.driverId && !transport.status.isTerminal)
        .length,
  ),
)
const animatedInProgressCount = useAnimatedNumber(
  computed(
    () =>
      transports.value.filter((transport) => transport.driverId && !transport.status.isTerminal)
        .length,
  ),
)
async function refreshPanel(): Promise<void> {
  await Promise.all([refresh(), loadDrivers(), loadStatuses(), loadOptions()])
}
</script>

<template>
  <main class="drivers-admin">
    <AdminSectionHeader
      eyebrow="Transport"
      title="Transporty"
      description="Kolejka przewozów, przypisani kierowcy i historia realizacji."
    >
      <template #actions>
        <Button
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          @click="refreshPanel"
          ><template #icon><RefreshCw :size="16" /></template
        ></Button>
        <Button v-if="canCreate" label="Nowe zlecenie" @click="openCreateDialog"
          ><template #icon><Plus :size="16" /></template
        ></Button>
      </template>
      <template v-if="canRead" #metrics>
        <section class="admin-metrics" aria-label="Podsumowanie załadowanych transportów">
          <AdminMetricCard :index="0">
            <Truck :size="19" /><span>Transporty na liście</span
            ><strong>{{ animatedTransportsCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard :index="1">
            <Clock :size="19" /><span>Oczekujące na liście</span
            ><strong>{{ animatedWaitingCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard class="admin-metrics__accent" :index="2">
            <Truck :size="19" /><span>W realizacji na liście</span
            ><strong>{{ animatedInProgressCount }}</strong>
          </AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>
    <Message v-if="!canRead" severity="warn" :closable="false"
      >Nie masz dostępu do transportów.</Message
    >
    <template v-else>
      <Message v-if="statusesError" severity="error" :closable="false">{{ statusesError }}</Message>
      <Message v-if="driversError" severity="error" :closable="false">{{ driversError }}</Message>
      <Message v-if="loadError" severity="error" :closable="false">{{ loadError }}</Message>
      <Message v-if="optionsError" severity="error" :closable="false"
        >{{ optionsError }}
        <Button label="Ponów pobieranie" severity="secondary" text @click="loadOptions"
      /></Message>
      <section class="drivers-card">
        <div class="drivers-filters">
          <Select
            v-model="statusFilter"
            :options="statuses"
            :loading="statusesLoading"
            option-label="label"
            option-value="code"
            show-clear
            placeholder="Wszystkie statusy"
            aria-label="Status transportu"
          />
          <Select
            v-model="sourceFilter"
            :options="driverTransportSourceOptions"
            option-label="label"
            option-value="value"
            show-clear
            placeholder="Wszystkie źródła"
            aria-label="Źródło transportu"
          />
          <Select
            v-model="departmentFilter"
            :options="departments"
            option-label="name"
            option-value="id"
            filter
            show-clear
            placeholder="Wszystkie działy"
            aria-label="Dział"
          />
          <Select
            v-model="driverFilter"
            :options="drivers"
            option-label="username"
            option-value="id"
            filter
            show-clear
            placeholder="Wszyscy kierowcy"
            aria-label="Kierowca"
          />
        </div>
        <DataTable
          :value="transports"
          data-key="id"
          :loading="isLoading"
          scrollable
          table-style="min-width: 1000px"
          @row-dblclick="selectTransport($event.data)"
        >
          <template #empty
            ><div class="drivers-state">Brak transportów dla wybranych filtrów.</div></template
          >
          <Column header="Utworzono przez">
            <template #body="{ data }"
              ><strong>{{
                data.creator?.username ??
                (data.source === driverTransportSources.automatic ? 'Automat' : 'Usunięty użytkownik')
              }}</strong></template
            >
          </Column>
          <Column header="Trasa"
            ><template #body="{ data }"
              ><strong>{{ (data.pickupWarehouse ?? data.pickupProductionSite)?.name }}</strong>
              <div class="driver-secondary">
                → {{ (data.deliveryWarehouse ?? data.deliveryProductionSite)?.name }}
              </div></template
            ></Column
          >
          <Column header="Dział">
            <template #body="{ data }">{{
              data.department?.name ?? 'Bez przypisanego działu'
            }}</template>
          </Column>
          <Column header="Status"
            ><template #body="{ data }"
              ><Tag :value="data.status.label" :style="getStatusStyle(data.status)" /></template
          ></Column>
          <Column header="Kierowca"
            ><template #body="{ data }">{{
              data.driver?.username ?? 'Nieprzypisany'
            }}</template></Column
          >
          <Column header="Ładunek"
            ><template #body="{ data }"
              >{{
                data.weightKg === null
                  ? 'Waga niepodana'
                  : formatWeight(data.weightKg, { unit: 'kg' })
              }}
              <div class="driver-secondary">
                {{
                  data.type === driverTransportTypes.custom
                    ? 'Ładunek opisowy'
                    : `${data.pallets.length} palet / skrzyń · ${data.orderItems.length} pozycji zamówień · ${data.shortages.length} braków`
                }}
              </div></template
            ></Column
          >
          <Column header="Typ"
            ><template #body="{ data }">{{
              driverTransportTypeLabels[data.type as keyof typeof driverTransportTypeLabels]
            }}</template></Column
          >
          <Column header="Źródło"
            ><template #body="{ data }">{{
              driverTransportSourceOptions.find((option) => option.value === data.source)?.label
            }}</template></Column
          >
          <Column header="Utworzono"
            ><template #body="{ data }">{{ formatDateTime(data.createdAt) }}</template></Column
          >
          <Column header="Szczegóły"
            ><template #body="{ data }"
              ><Button
                text
                rounded
                severity="secondary"
                aria-label="Szczegóły transportu"
                title="Szczegóły"
                @click="selectTransport(data)"
                ><template #icon><Eye :size="16" /></template></Button></template
          ></Column>
        </DataTable>
        <footer class="drivers-pagination">
          <span>Wyświetlono {{ transports.length }} transportów</span
          ><Button
            v-if="hasMore"
            label="Pokaż kolejne"
            severity="secondary"
            outlined
            :loading="isLoading"
            @click="loadTransports(true)"
          />
        </footer>
      </section>
    </template>
    <ManualTransportFormDialog
      v-model:visible="createDialogVisible"
      :saving="isSaving"
      :error="saveError"
      @save="saveManualTransport"
    />
    <DriverTransportDetailsDialog
      v-model:visible="detailsVisible"
      :transport="selectedTransport"
      :loading="detailsLoading"
      :error="detailsError"
      :can-manage="canManage"
      :statuses="statuses"
      :drivers="drivers"
      :saving="isSavingStatus"
      :save-error="statusSaveError"
      :options-loading="statusesLoading"
      :options-error="statusesError || driversError"
      @save-status="saveTransportStatus"
    />
  </main>
</template>

<style src="../shared/adminMetrics.css"></style>
<style src="./driversAdmin.css"></style>
