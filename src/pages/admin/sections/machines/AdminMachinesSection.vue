<script setup lang="ts">
import { computed } from 'vue'
import { Activity, Pencil, Plus, Power, RefreshCw, Settings2, Zap } from '@lucide/vue'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Select from 'primevue/select'

import { machineTypeOptions, machineTypes } from '@/constants/machines/machines.const'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import MachineFormDialog from './MachineFormDialog.vue'
import { useAdminMachines } from './composables/useAdminMachines'

const {
  selectedType,
  activeMachinesCount,
  confirmDeactivateMachine,
  dialogVisible,
  editedMachine,
  inactiveMachinesCount,
  isLoading,
  isSaving,
  machines,
  loadMachines,
  openCreateDialog,
  openEditDialog,
  productionSites,
  saveMachine,
} = useAdminMachines()
const animatedMachinesCount = useAnimatedNumber(computed(() => machines.value.length))
const animatedActiveMachinesCount = useAnimatedNumber(activeMachinesCount)
const animatedInactiveMachinesCount = useAnimatedNumber(inactiveMachinesCount)
</script>

<template>
  <main class="machines-admin">
    <AdminSectionHeader
      eyebrow="Operacje"
      title="Maszyny"
      description="Zarządzaj maszynami dostępnymi podczas planowania produkcji i obsługi materiałów."
    >
      <template #actions>
        <div class="machines-admin__actions">
          <Select v-model="selectedType" :options="machineTypeOptions" option-label="label" option-value="value" placeholder="Wszystkie typy" show-clear />
          <Button
            type="button"
            label="Odśwież"
            severity="secondary"
            outlined
            :loading="isLoading"
            @click="loadMachines"
          >
            <template #icon><RefreshCw :size="16" /></template>
          </Button>
          <Button type="button" label="Dodaj maszynę" @click="openCreateDialog">
            <template #icon><Plus :size="16" /></template>
          </Button>
        </div>
      </template>

      <template #metrics>
        <section class="machines-metrics" aria-label="Podsumowanie maszyn">
          <AdminMetricCard :index="0">
            <Zap :size="19" /><span>Wszystkie</span><strong>{{ animatedMachinesCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard :index="1">
            <Activity :size="19" /><span>Aktywne</span><strong>{{ animatedActiveMachinesCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard class="machines-metrics__accent" :index="2">
            <Settings2 :size="19" /><span>Wyłączone</span><strong>{{ animatedInactiveMachinesCount }}</strong>
          </AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>

    <section class="machines-table-card">
      <div v-if="isLoading" class="machines-table__state">Ładowanie maszyn…</div>
      <div v-else-if="machines.length === 0" class="machines-table__state">
        <Zap :size="28" />
        <strong>Brak skonfigurowanych maszyn.</strong>
      </div>
      <div v-else class="machines-table-wrap">
        <table class="machines-table">
          <thead>
            <tr>
              <th>Maszyna</th>
              <th>Typ</th>
              <th>Opis</th>
              <th>Oddział produkcji</th>
              <th>Kolor</th>
              <th>Status</th>
              <th>Kolejność</th>
              <th class="machines-table__actions">Akcje</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="machine in machines" :key="machine.id">
              <td>
                <div class="machine-name">
                  <span><Zap :size="16" /></span><strong>{{ machine.name }}</strong>
                </div>
              </td>
              <td>{{ machine.type === machineTypes.LASER ? 'Laser' : 'Gilotyna' }}</td>
              <td class="machines-table__description">{{ machine.description || '—' }}</td>
              <td>{{ machine.productionSite?.name ?? 'Nieprzypisany' }}</td>
              <td>
                <span
                  class="machine-color-dot"
                  :style="{ '--machine-color': machine.color ?? '#94a3b8' }"
                  :title="machine.color ?? 'Kolor domyślny'"
                />
              </td>
              <td>
                <Tag
                  :value="machine.active ? 'Aktywny' : 'Wyłączony'"
                  :severity="machine.active ? 'success' : 'secondary'"
                />
              </td>
              <td>{{ machine.sortOrder }}</td>
              <td class="machines-table__actions">
                <div class="machine-actions">
                  <Button
                    type="button"
                    severity="secondary"
                    text
                    rounded
                    aria-label="Edytuj maszynę"
                    title="Edytuj"
                    @click="openEditDialog(machine)"
                    ><template #icon><Pencil :size="16" /></template
                  ></Button>
                  <Button
                    v-if="machine.active"
                    type="button"
                    severity="danger"
                    text
                    rounded
                    aria-label="Wyłącz maszynę"
                    title="Wyłącz"
                    @click="confirmDeactivateMachine(machine)"
                    ><template #icon><Power :size="16" /></template
                  ></Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <MachineFormDialog
      v-model:visible="dialogVisible"
      :machine="editedMachine"
      :production-sites="productionSites"
      :saving="isSaving"
      @save="saveMachine"
    />
  </main>
</template>

<style scoped>
.machines-admin {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}
.machines-admin__actions,
.machine-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.machines-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.machines-metrics article {
  min-height: 92px;
  display: grid;
  grid-template-columns: 24px 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  padding: 18px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
}
.machines-metrics svg {
  color: var(--app-primary);
}
.machines-metrics span {
  color: var(--app-text-muted);
  font-size: 0.84rem;
}
.machines-metrics strong {
  grid-column: 2;
  color: var(--app-text-heading);
  font-size: 1.5rem;
}
.machines-metrics__accent {
  border-color: var(--color-primary-100) !important;
  background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important;
}
.machines-metrics__accent svg,
.machines-metrics__accent strong {
  color: var(--color-white);
}
.machines-metrics__accent span {
  color: color-mix(in srgb, var(--color-white) 74%, transparent);
}
.machines-table-card {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.machines-table-wrap {
  overflow: auto;
}
.machines-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
}
.machines-table th {
  padding: 12px 16px;
  color: var(--app-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.025em;
  text-align: left;
  text-transform: uppercase;
}
.machines-table td {
  padding: 14px 16px;
  border-top: 1px solid var(--app-border);
  color: var(--app-text-soft);
  font-size: 0.84rem;
  font-weight: 600;
}
.machine-name {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--app-text-heading);
}
.machine-name span {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.machine-color-dot {
  width: 10px;
  height: 10px;
  display: inline-block;
  border-radius: 50%;
  background: var(--machine-color);
  box-shadow: 0 0 0 4px rgba(148, 163, 184, 0.16);
}
.machines-table__description {
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.machines-table__actions {
  width: 1%;
  text-align: right !important;
  white-space: nowrap;
}
.machine-actions {
  justify-content: flex-end;
}
.machines-table__state {
  min-height: 220px;
  display: grid;
  place-content: center;
  gap: 9px;
  color: var(--app-text-muted);
  font-size: 0.85rem;
  text-align: center;
}
.machines-table__state svg {
  justify-self: center;
}
.machines-table__state strong {
  color: var(--app-text-soft);
}
@media (max-width: 700px) {
  .machines-admin {
    padding: 18px;
  }
  .machines-admin__actions {
    width: 100%;
  }
  .machines-admin__actions :deep(.p-button) {
    flex: 1;
  }
  .machines-metrics {
    grid-template-columns: 1fr;
  }
}
</style>
