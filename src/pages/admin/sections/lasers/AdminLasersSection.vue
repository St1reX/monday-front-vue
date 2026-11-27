<script setup lang="ts">
import { computed } from 'vue'
import { Activity, Pencil, Plus, Power, RefreshCw, Settings2, Zap } from '@lucide/vue'
import Button from 'primevue/button'
import Tag from 'primevue/tag'

import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import LaserFormDialog from './LaserFormDialog.vue'
import { useAdminLasers } from './composables/useAdminLasers'

const {
  activeLasersCount,
  confirmDeactivateLaser,
  dialogVisible,
  editedLaser,
  inactiveLasersCount,
  isLoading,
  isSaving,
  lasers,
  loadLasers,
  openCreateDialog,
  openEditDialog,
  productionSites,
  saveLaser,
} = useAdminLasers()
const animatedLasersCount = useAnimatedNumber(computed(() => lasers.value.length))
const animatedActiveLasersCount = useAnimatedNumber(activeLasersCount)
const animatedInactiveLasersCount = useAnimatedNumber(inactiveLasersCount)
</script>

<template>
  <main class="lasers-admin">
    <AdminSectionHeader
      eyebrow="Operacje"
      title="Lasery"
      description="Zarządzaj maszynami dostępnymi podczas planowania produkcji i obsługi materiałów."
    >
      <template #actions>
        <div class="lasers-admin__actions">
          <Button
            type="button"
            label="Odśwież"
            severity="secondary"
            outlined
            :loading="isLoading"
            @click="loadLasers"
          >
            <template #icon><RefreshCw :size="16" /></template>
          </Button>
          <Button type="button" label="Dodaj laser" @click="openCreateDialog">
            <template #icon><Plus :size="16" /></template>
          </Button>
        </div>
      </template>

      <template #metrics>
        <section class="lasers-metrics" aria-label="Podsumowanie laserów">
          <AdminMetricCard :index="0">
            <Zap :size="19" /><span>Wszystkie</span><strong>{{ animatedLasersCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard :index="1">
            <Activity :size="19" /><span>Aktywne</span><strong>{{ animatedActiveLasersCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard class="lasers-metrics__accent" :index="2">
            <Settings2 :size="19" /><span>Wyłączone</span><strong>{{ animatedInactiveLasersCount }}</strong>
          </AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>

    <section class="lasers-table-card">
      <div v-if="isLoading" class="lasers-table__state">Ładowanie laserów…</div>
      <div v-else-if="lasers.length === 0" class="lasers-table__state">
        <Zap :size="28" />
        <strong>Brak skonfigurowanych laserów.</strong>
      </div>
      <div v-else class="lasers-table-wrap">
        <table class="lasers-table">
          <thead>
            <tr>
              <th>Laser</th>
              <th>Opis</th>
              <th>Oddział produkcji</th>
              <th>Kolor</th>
              <th>Status</th>
              <th>Kolejność</th>
              <th class="lasers-table__actions">Akcje</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="laser in lasers" :key="laser.id">
              <td>
                <div class="laser-name">
                  <span><Zap :size="16" /></span><strong>{{ laser.name }}</strong>
                </div>
              </td>
              <td class="lasers-table__description">{{ laser.description || '—' }}</td>
              <td>{{ laser.productionSite?.name ?? 'Nieprzypisany' }}</td>
              <td>
                <span
                  class="laser-color-dot"
                  :style="{ '--laser-color': laser.color ?? '#94a3b8' }"
                  :title="laser.color ?? 'Kolor domyślny'"
                />
              </td>
              <td>
                <Tag
                  :value="laser.active ? 'Aktywny' : 'Wyłączony'"
                  :severity="laser.active ? 'success' : 'secondary'"
                />
              </td>
              <td>{{ laser.sortOrder }}</td>
              <td class="lasers-table__actions">
                <div class="laser-actions">
                  <Button
                    type="button"
                    severity="secondary"
                    text
                    rounded
                    aria-label="Edytuj laser"
                    title="Edytuj"
                    @click="openEditDialog(laser)"
                    ><template #icon><Pencil :size="16" /></template
                  ></Button>
                  <Button
                    v-if="laser.active"
                    type="button"
                    severity="danger"
                    text
                    rounded
                    aria-label="Wyłącz laser"
                    title="Wyłącz"
                    @click="confirmDeactivateLaser(laser)"
                    ><template #icon><Power :size="16" /></template
                  ></Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <LaserFormDialog
      v-model:visible="dialogVisible"
      :laser="editedLaser"
      :production-sites="productionSites"
      :saving="isSaving"
      @save="saveLaser"
    />
  </main>
</template>

<style scoped>
.lasers-admin {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}
.lasers-admin__actions,
.laser-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.lasers-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.lasers-metrics article {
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
.lasers-metrics svg {
  color: var(--app-primary);
}
.lasers-metrics span {
  color: var(--app-text-muted);
  font-size: 0.84rem;
}
.lasers-metrics strong {
  grid-column: 2;
  color: var(--app-text-heading);
  font-size: 1.5rem;
}
.lasers-metrics__accent {
  border-color: var(--color-primary-100) !important;
  background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important;
}
.lasers-metrics__accent svg,
.lasers-metrics__accent strong {
  color: var(--color-white);
}
.lasers-metrics__accent span {
  color: color-mix(in srgb, var(--color-white) 74%, transparent);
}
.lasers-table-card {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.lasers-table-wrap {
  overflow: auto;
}
.lasers-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
}
.lasers-table th {
  padding: 12px 16px;
  color: var(--app-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.025em;
  text-align: left;
  text-transform: uppercase;
}
.lasers-table td {
  padding: 14px 16px;
  border-top: 1px solid var(--app-border);
  color: var(--app-text-soft);
  font-size: 0.84rem;
  font-weight: 600;
}
.laser-name {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--app-text-heading);
}
.laser-name span {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.laser-color-dot {
  width: 10px;
  height: 10px;
  display: inline-block;
  border-radius: 50%;
  background: var(--laser-color);
  box-shadow: 0 0 0 4px rgba(148, 163, 184, 0.16);
}
.lasers-table__description {
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lasers-table__actions {
  width: 1%;
  text-align: right !important;
  white-space: nowrap;
}
.laser-actions {
  justify-content: flex-end;
}
.lasers-table__state {
  min-height: 220px;
  display: grid;
  place-content: center;
  gap: 9px;
  color: var(--app-text-muted);
  font-size: 0.85rem;
  text-align: center;
}
.lasers-table__state svg {
  justify-self: center;
}
.lasers-table__state strong {
  color: var(--app-text-soft);
}
@media (max-width: 700px) {
  .lasers-admin {
    padding: 18px;
  }
  .lasers-admin__actions {
    width: 100%;
  }
  .lasers-admin__actions :deep(.p-button) {
    flex: 1;
  }
  .lasers-metrics {
    grid-template-columns: 1fr;
  }
}
</style>
