<script setup lang="ts">
import { computed, ref } from 'vue'
import { Building2, Circle, Layers3, Pencil, Plus, RefreshCw, Settings2, Search } from '@lucide/vue'
import Accordion from 'primevue/accordion'
import AccordionContent from 'primevue/accordioncontent'
import AccordionHeader from 'primevue/accordionheader'
import AccordionPanel from 'primevue/accordionpanel'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'

import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import StatusFormDialog from './StatusFormDialog.vue'
import { useAdminStatuses } from './composables/useAdminStatuses'

const {
  activeStatusesCount,
  departmentStatusesCount,
  expandedScopeValues,
  groupedStatuses,
  isLoading,
  isSaving,
  loadStatuses,
  openCreateDialog,
  openEditDialog,
  saveStatus,
  deleteStatus,
  search,
  canAddStatus,
  canEditStatus,
  editedStatus,
  statusDialogDepartmentId,
  statusDialogDepartmentName,
  statusDialogScope,
  statusDialogVisible,
  statusStyle,
} = useAdminStatuses()
const animatedStatusesCount = useAnimatedNumber(activeStatusesCount)
const animatedGroupedStatusesCount = useAnimatedNumber(computed(() => groupedStatuses.value.length))
const animatedDepartmentStatusesCount = useAnimatedNumber(departmentStatusesCount)
const expandedDepartmentValues = ref<Record<string, string[]>>({})
</script>

<template>
  <main class="statuses-admin">
    <AdminSectionHeader
      eyebrow="System"
      title="Statusy"
      description="Konfiguracja statusów workflow. Edycja biznesowa dotyczy tylko braków i pozycji działowych."
    >
      <template #actions>
        <Button
          type="button"
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          @click="loadStatuses"
        >
          <template #icon><RefreshCw :size="16" /></template>
        </Button>
      </template>

      <template #metrics>
        <section class="statuses-metrics" aria-label="Podsumowanie statusów">
          <AdminMetricCard :index="0"><Circle :size="19" /><span>Aktywne</span><strong>{{ animatedStatusesCount }}</strong></AdminMetricCard>
          <AdminMetricCard :index="1"><Layers3 :size="19" /><span>Zakresy</span><strong>{{ animatedGroupedStatusesCount }}</strong></AdminMetricCard>
          <AdminMetricCard :index="2"><Building2 :size="19" /><span>Przypisane do działów</span><strong>{{ animatedDepartmentStatusesCount }}</strong></AdminMetricCard>
          <AdminMetricCard class="statuses-metrics__accent" :index="3"><Settings2 :size="19" /><span>Edycja</span><strong>2 scope’y</strong></AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>

    <section class="statuses-workspace">
      <header class="statuses-workspace__toolbar">
        <div>
          <h2>Rejestr statusów</h2>
          <span>Role biznesowe, aktywność i kolejność można zmieniać tylko tam, gdzie nie naruszy to historii.</span>
        </div>
        <label class="statuses-search">
          <Search :size="16" />
          <InputText v-model="search" placeholder="Szukaj po nazwie, kodzie lub dziale" />
        </label>
      </header>

      <div v-if="isLoading" class="statuses-state">Ładowanie statusów...</div>
      <div v-else-if="groupedStatuses.length === 0" class="statuses-state">
        Brak statusów pasujących do wyszukiwania.
      </div>
      <Accordion v-else v-model:value="expandedScopeValues" multiple class="statuses-groups">
        <AccordionPanel v-for="scopeGroup in groupedStatuses" :key="scopeGroup.scope" :value="scopeGroup.scope" class="status-scope">
          <AccordionHeader class="status-scope__header">
            <span class="status-scope__header-main"><Layers3 :size="18" /><strong>{{ scopeGroup.label }}</strong></span>
            <span class="status-scope__header-meta">
              <code>{{ scopeGroup.scope }}</code>
            </span>
          </AccordionHeader>

          <AccordionContent class="status-scope__content">
            <Accordion v-model:value="expandedDepartmentValues[scopeGroup.scope]" multiple>
              <component
                :is="departmentGroup.departmentId === null ? 'section' : AccordionPanel"
                v-for="departmentGroup in scopeGroup.departments"
                :key="departmentGroup.departmentId ?? 'global'"
                :value="String(departmentGroup.departmentId)"
                class="status-department"
              >
                <header class="status-department__header">
                  <component
                    :is="departmentGroup.departmentId === null ? 'span' : AccordionHeader"
                    :class="{ 'status-department__toggle': departmentGroup.departmentId !== null }"
                  >
                    <span class="status-department__title"><Building2 :size="15" /><span>{{ departmentGroup.departmentName }}</span></span>
                  </component>
                  <Button
                    v-if="canAddStatus(scopeGroup.scope, departmentGroup.departmentId)"
                    type="button"
                    label="Dodaj status"
                    severity="secondary"
                    outlined
                    size="small"
                    @click="openCreateDialog(scopeGroup.scope, departmentGroup.departmentId, departmentGroup.departmentName)"
                  ><template #icon><Plus :size="14" /></template></Button>
                </header>
                <component
                  :is="departmentGroup.departmentId === null ? 'div' : AccordionContent"
                  class="status-department__content"
                >
                  <div v-if="departmentGroup.statuses.length === 0" class="status-department__empty">Brak skonfigurowanych statusów.</div>
                  <table
                    v-else
                    class="status-table"
                    :aria-label="`${scopeGroup.label} — ${departmentGroup.departmentName}`"
                  >
                    <thead>
                      <tr>
                        <th scope="col" class="status-table__order">Kolejność</th>
                        <th scope="col">Status</th>
                        <th scope="col" class="status-table__properties">Właściwości</th>
                        <th scope="col" class="status-table__actions">Akcje</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="status in departmentGroup.statuses" :key="status.id" :style="statusStyle(status)">
                        <td class="status-table__order">
                          <span class="status-order" :aria-label="`Kolejność: ${status.sortOrder}`">{{ status.sortOrder }}</span>
                        </td>
                        <td class="status-table__status">
                          <div class="status-identity">
                            <span class="status-identity__dot" aria-hidden="true" />
                            <div class="status-identity__name">
                              <strong>{{ status.label }}</strong>
                              <code>{{ status.code }}</code>
                            </div>
                          </div>
                        </td>
                        <td class="status-table__properties">
                          <div class="status-flags">
                            <Tag v-if="status.isDefault" value="Domyślny" severity="info" />
                            <Tag v-if="status.isCutStatus" value="Wycięty" severity="contrast" />
                            <Tag v-if="status.isTerminal" value="Terminalny" severity="success" />
                            <Tag v-if="status.isArchiveStatus" value="Archiwalny" severity="secondary" />
                            <Tag v-if="!status.active" value="Nieaktywny" severity="warn" />
                          </div>
                        </td>
                        <td class="status-table__actions">
                          <Button
                            v-if="canEditStatus(status)"
                            type="button"
                            label="Edytuj"
                            :aria-label="`Edytuj status ${status.label}`"
                            severity="secondary"
                            outlined
                            size="small"
                            @click="openEditDialog(status)"
                          ><template #icon><Pencil :size="14" /></template></Button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </component>
              </component>
            </Accordion>
          </AccordionContent>
        </AccordionPanel>
      </Accordion>
    </section>

    <StatusFormDialog
      v-model:visible="statusDialogVisible"
      :status="editedStatus"
      :scope="statusDialogScope"
      :department-id="statusDialogDepartmentId"
      :department-name="statusDialogDepartmentName"
      :saving="isSaving"
      @save="saveStatus"
      @delete="deleteStatus"
    />
  </main>
</template>

<style scoped>
.statuses-admin {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
  color: var(--app-text-heading);
}

.statuses-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.statuses-metrics article {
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
.statuses-metrics svg { color: var(--app-text-muted); }
.statuses-metrics span { color: var(--app-text-muted); font-size: .84rem; }
.statuses-metrics strong { grid-column: 2; font-size: 1.5rem; }
.statuses-metrics__accent {
  border-color: var(--color-primary-100) !important;
  background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important;
}
.statuses-metrics__accent svg, .statuses-metrics__accent strong { color: var(--color-white); }
.statuses-metrics__accent span { color: color-mix(in srgb, var(--color-white) 74%, transparent); }
.statuses-metrics__accent strong { font-size: 1.12rem; }

.statuses-workspace {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  container-type: inline-size;
}
.statuses-workspace__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 20px; border-bottom: 1px solid var(--app-border); }
.statuses-workspace h2 { margin: 0 0 4px; font-size: 1rem; }
.statuses-workspace__toolbar span { color: var(--app-text-muted); font-size: .86rem; }
.statuses-search { position: relative; flex-shrink: 0; width: min(320px, 100%); }
.statuses-search > svg { position: absolute; z-index: 1; top: 50%; left: 12px; transform: translateY(-50%); color: #8a96a8; pointer-events: none; }
.statuses-search :deep(.p-inputtext) { width: 100%; padding-left: 38px; }
.statuses-state { min-height: 220px; display: grid; place-items: center; color: var(--app-text-muted); font-size: .86rem; font-weight: 650; text-align: center; }
.statuses-groups { display: grid; gap: 16px; padding: 18px; background: var(--app-bg); }

.status-scope { overflow: hidden; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); background: var(--app-surface); }
.status-scope__header {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border: 0;
  background: var(--app-bg);
  color: inherit;
  cursor: pointer;
  text-align: left;
}
.status-scope__header:hover { background: var(--app-bg); }
.status-scope__header-main, .status-scope__header-meta { display: flex; align-items: center; }
.status-scope__header-main { gap: 8px; min-width: 0; font-size: .94rem; }
.status-scope__header-meta { margin-left: auto; }
.status-scope__header svg { flex-shrink: 0; color: var(--app-primary); }
.status-scope__header:focus-visible, .status-department__toggle:focus-visible { outline: 2px solid var(--app-primary); outline-offset: -2px; }
.status-scope__content { border-top: 1px solid #e7edf4; }
.status-scope__content :deep(.p-accordioncontent-content) { padding: 0; }
.status-scope code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.status-scope__header code { color: #6d7b90; font-size: .72rem; }

.status-department + .status-department { border-top: 1px solid var(--app-border); }
.status-department__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 54px;
  padding: 10px 16px;
  background: var(--app-surface-muted);
  color: var(--app-text-soft);
  font-size: .8rem;
  font-weight: 750;
}
.status-department__title { display: flex; align-items: center; gap: 8px; }
.status-department__title svg { flex-shrink: 0; color: #7a8ba3; }
.status-department__header > .p-button { flex-shrink: 0; font-size: .72rem; }
.status-department__toggle {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  align-self: stretch;
  gap: 12px;
  margin: -10px 0 -10px -16px;
  padding: 10px 16px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.status-department__toggle:hover { background: var(--app-surface-muted); }
.status-department__empty { padding: 24px 16px; color: var(--app-text-muted); font-size: .8rem; }

.status-table { width: 100%; border-collapse: collapse; table-layout: fixed; text-align: left; }
.status-table th { padding: 10px 16px; background: var(--app-bg); color: #738198; font-size: .68rem; font-weight: 650; }
.status-table td { padding: 14px 16px; border-top: 1px solid var(--app-border); vertical-align: middle; }
.status-table tbody tr:hover { background: var(--app-bg); }
.status-table__order { width: 84px; text-align: center; }
.status-table__properties { width: 36%; }
.status-table__actions { width: 108px; text-align: right; }
.status-order { display: inline-flex; min-width: 32px; justify-content: center; padding: 5px 6px; border: 1px solid var(--app-border); border-radius: var(--app-radius-sm); background: var(--app-surface-muted); color: var(--app-text-soft); font-size: .75rem; font-weight: 650; font-variant-numeric: tabular-nums; }
.status-identity { display: flex; align-items: center; gap: 12px; min-width: 0; }
.status-identity__dot { flex-shrink: 0; width: 9px; height: 9px; border-radius: 50%; background: var(--status-color, #94a3b8); box-shadow: 0 0 0 4px var(--status-color-muted, #f1f5f9); }
.status-identity__name { display: grid; gap: 5px; min-width: 0; }
.status-identity__name strong { color: var(--app-text); font-size: .86rem; font-weight: 650; overflow-wrap: anywhere; }
.status-identity__name code { color: var(--app-text-muted); font-size: .68rem; overflow-wrap: anywhere; }
.status-flags { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.status-flags :deep(.p-tag) { font-size: .63rem; font-weight: 650; }

@container (max-width: 640px) {
  .statuses-workspace__toolbar { align-items: stretch; flex-direction: column; gap: 14px; }
  .statuses-search { width: 100%; }
  .statuses-groups { padding: 10px; }
  .status-scope__header { flex-wrap: wrap; gap: 8px; }
  .status-scope__header-meta { display: none; }
  .status-table, .status-table tbody { display: block; }
  .status-table thead { display: none; }
  .status-table tbody tr { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 0 12px; padding: 14px 12px; border-top: 1px solid var(--app-border); }
  .status-table td { width: auto; padding: 0; border: 0; }
  .status-table__order { grid-column: 1; grid-row: 1; }
  .status-table__status { grid-column: 2; grid-row: 1; }
  .status-table__actions { grid-column: 3; grid-row: 1; }
  .status-table__properties { grid-column: 2 / -1; grid-row: 2; }
  .status-flags { gap: 5px; }
  .status-flags :deep(.p-tag) { margin-top: 10px; }
  .status-table__actions :deep(.p-button-label) { display: none; }
}

@media (max-width: 900px) {
  .statuses-admin { padding: 22px; }
  .statuses-metrics { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 620px) {
  .statuses-admin { padding: 16px; }
  .statuses-metrics { gap: 8px; }
  .statuses-metrics article { min-height: 75px; padding: 12px; }
}
</style>
