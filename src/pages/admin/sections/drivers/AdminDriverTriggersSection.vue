<script setup lang="ts">
import { computed } from 'vue'
import { Activity, Pencil, Plus, Power, RefreshCw, Settings2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Message from 'primevue/message'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { formatWeight } from '@/utils/formatting/numberUtils'
import DriverTriggerFormDialog from './components/DriverTriggerFormDialog.vue'
import { useAdminDriverTriggers } from './composables/useAdminDriverTriggers'
import { useDriverFormOptions } from './composables/useDriverFormOptions'

const { departments, contractors, locations, isLoadingOptions, optionsError, loadOptions } =
  useDriverFormOptions(true)
const {
  canManage,
  triggers,
  filteredTriggers,
  isLoading,
  isSaving,
  loadError,
  saveError,
  dialogVisible,
  editedTrigger,
  search,
  departmentFilter,
  activityFilter,
  loadTriggers,
  openCreateDialog,
  openEditDialog,
  saveTrigger,
  confirmDeactivateTrigger,
} = useAdminDriverTriggers()
const activityOptions = [
  { label: 'Aktywne', value: true },
  { label: 'Wyłączone', value: false },
]
const animatedTriggersCount = useAnimatedNumber(computed(() => triggers.value.length))
const animatedActiveCount = useAnimatedNumber(
  computed(() => triggers.value.filter((trigger) => trigger.active).length),
)
const animatedInactiveCount = useAnimatedNumber(
  computed(() => triggers.value.filter((trigger) => !trigger.active).length),
)
</script>

<template>
  <main class="drivers-admin">
    <AdminSectionHeader
      eyebrow="Transport"
      title="Triggery"
      description="Reguły tworzenia transportów po zatwierdzeniu palet lub zamówień na dziale."
    >
      <template #actions
        ><Button
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          @click="loadTriggers"
          ><template #icon><RefreshCw :size="16" /></template></Button
        ><Button v-if="canManage" label="Dodaj trigger" @click="openCreateDialog"
          ><template #icon><Plus :size="16" /></template></Button
      ></template>
      <template v-if="canManage" #metrics>
        <section class="admin-metrics" aria-label="Podsumowanie triggerów">
          <AdminMetricCard :index="0">
            <Settings2 :size="19" /><span>Wszystkie triggery</span
            ><strong>{{ animatedTriggersCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard :index="1">
            <Activity :size="19" /><span>Aktywne</span><strong>{{ animatedActiveCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard class="admin-metrics__accent" :index="2">
            <Power :size="19" /><span>Wyłączone</span><strong>{{ animatedInactiveCount }}</strong>
          </AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>
    <Message v-if="!canManage" severity="warn" :closable="false"
      >Zarządzanie triggerami wymaga uprawnień do zarządzania modułem Transport.</Message
    >
    <template v-else>
      <Message v-if="loadError" severity="error" :closable="false">{{ loadError }}</Message>
      <Message v-if="optionsError" severity="error" :closable="false"
        >{{ optionsError }}
        <Button label="Ponów pobieranie" severity="secondary" text @click="loadOptions"
      /></Message>
      <section class="drivers-card">
        <div class="drivers-filters">
          <InputText
            v-model="search"
            placeholder="Szukaj nazwy, działu lub kontrahenta"
            aria-label="Szukaj triggera"
          /><Select
            v-model="departmentFilter"
            :options="departments"
            option-label="name"
            option-value="id"
            show-clear
            filter
            placeholder="Wszystkie działy"
            aria-label="Dział"
          /><Select
            v-model="activityFilter"
            :options="activityOptions"
            option-label="label"
            option-value="value"
            show-clear
            placeholder="Wszystkie statusy"
            aria-label="Aktywność triggera"
          />
        </div>
        <DataTable
          :value="filteredTriggers"
          data-key="id"
          :loading="isLoading"
          scrollable
          paginator
          :rows="25"
          table-style="min-width: 1000px"
        >
          <template #empty
            ><div class="drivers-state">Brak triggerów dla wybranych filtrów.</div></template
          >
          <Column header="Trigger"
            ><template #body="{ data }"
              ><strong>{{ data.name }}</strong>
              <div class="driver-secondary">#{{ data.id }}</div></template
            ></Column
          >
          <Column field="priority" header="Priorytet" />
          <Column field="department.name" header="Dział" />
          <Column header="Kontrahent"
            ><template #body="{ data }">{{ data.contractor?.name ?? 'Dowolny' }}</template></Column
          >
          <Column header="Trasa"
            ><template #body="{ data }"
              >{{ (data.pickupWarehouse ?? data.pickupProductionSite)?.name }}
              <div class="driver-secondary">
                → {{ (data.deliveryWarehouse ?? data.deliveryProductionSite)?.name }}
              </div></template
            ></Column
          >
          <Column header="Limity"
            ><template #body="{ data }"
              ><div>
                {{
                  data.maxPallets === null
                    ? 'Bez limitu liczby'
                    : `${data.maxPallets} palet / skrzyń`
                }}
              </div>
              <div class="driver-secondary">
                {{
                  data.maxWeightKg === null
                    ? 'Bez limitu wagi'
                    : formatWeight(data.maxWeightKg, { unit: 'kg' })
                }}
              </div></template
            ></Column
          >
          <Column header="Status"
            ><template #body="{ data }"
              ><Tag
                :value="data.active ? 'Aktywny' : 'Wyłączony'"
                :severity="data.active ? 'success' : 'secondary'" /></template
          ></Column>
          <Column header="Akcje"
            ><template #body="{ data }"
              ><div class="drivers-actions">
                <Button
                  text
                  rounded
                  severity="secondary"
                  title="Edytuj trigger"
                  aria-label="Edytuj trigger"
                  @click="openEditDialog(data)"
                  ><template #icon><Pencil :size="16" /></template></Button
                ><Button
                  v-if="data.active"
                  text
                  rounded
                  severity="danger"
                  title="Wyłącz trigger"
                  aria-label="Wyłącz trigger"
                  @click="confirmDeactivateTrigger(data)"
                  ><template #icon><Power :size="16" /></template
                ></Button></div></template
          ></Column>
        </DataTable>
      </section>
    </template>
    <DriverTriggerFormDialog
      v-model:visible="dialogVisible"
      :trigger="editedTrigger"
      :saving="isSaving"
      :error="saveError"
      :departments="departments"
      :contractors="contractors"
      :locations="locations"
      :options-loading="isLoadingOptions"
      :options-error="optionsError"
      @save="saveTrigger"
    />
  </main>
</template>

<style src="../shared/adminMetrics.css"></style>
<style src="./driversAdmin.css"></style>
