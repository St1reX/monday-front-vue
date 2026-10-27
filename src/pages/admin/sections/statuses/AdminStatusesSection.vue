<script setup lang="ts">
import { computed } from 'vue'
import { Building2, Circle, Layers3, Palette, RefreshCw, Search } from '@lucide/vue'
import Accordion from 'primevue/accordion'
import AccordionContent from 'primevue/accordioncontent'
import AccordionHeader from 'primevue/accordionheader'
import AccordionPanel from 'primevue/accordionpanel'
import Button from 'primevue/button'
import ColorPicker from 'primevue/colorpicker'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'

import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import { useAdminStatuses } from './composables/useAdminStatuses'

const {
  departmentStatusesCount,
  expandedScopeValues,
  getStatusColor,
  groupedStatuses,
  isLoading,
  isSavingStatus,
  loadStatuses,
  saveStatusColor,
  search,
  setDraftColor,
  statuses,
  statusStyle,
} = useAdminStatuses()
const animatedStatusesCount = useAnimatedNumber(computed(() => statuses.value.length))
const animatedGroupedStatusesCount = useAnimatedNumber(computed(() => groupedStatuses.value.length))
const animatedDepartmentStatusesCount = useAnimatedNumber(departmentStatusesCount)
</script>

<template>
  <main class="statuses-admin">
    <AdminSectionHeader
      eyebrow="System"
      title="Statusy"
      description="Przegląd aktywnych statusów workflow. Edytować można wyłącznie ich kolor."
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
          <AdminMetricCard class="statuses-metrics__accent" :index="3"><Palette :size="19" /><span>Edycja</span><strong>Kolory</strong></AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>

    <section class="statuses-workspace">
      <header class="statuses-workspace__toolbar">
        <div>
          <h2>Konfiguracja prezentacji</h2>
          <span>Kody, kolejność i znaczenie biznesowe statusów są chronione przez system.</span>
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
            <section
              v-for="departmentGroup in scopeGroup.departments"
              :key="departmentGroup.departmentId ?? 'global'"
              class="status-department"
            >
              <header><Building2 :size="15" /><span>{{ departmentGroup.departmentName }}</span></header>
              <div class="status-list">
                <article
                  v-for="status in departmentGroup.statuses"
                  :key="status.id"
                  class="status-row"
                  :style="statusStyle(status)"
                >
                  <span class="status-row__dot" />
                  <div class="status-row__name"><strong>{{ status.label }}</strong><code>{{ status.code }}</code></div>
                  <div class="status-row__flags">
                    <Tag v-if="status.isDefault" value="Domyślny" severity="info" />
                    <Tag v-if="status.isTerminal" value="Terminalny" severity="success" />
                  </div>
                  <label class="status-row__color">
                    <span>Kolor</span>
                    <ColorPicker
                      :model-value="getStatusColor(status)"
                      format="hex"
                      :disabled="isSavingStatus(status.id)"
                      :input-id="`status-color-${status.id}`"
                      :pt="{ preview: { 'aria-label': `Zmień kolor statusu ${status.label}` } }"
                      @update:model-value="setDraftColor(status.id, $event)"
                      @hide="saveStatusColor(status)"
                    />
                  </label>
                </article>
              </div>
            </section>
          </AccordionContent>
        </AccordionPanel>
      </Accordion>
    </section>
  </main>
</template>

<style scoped>
.statuses-admin { min-height: 100vh; display: grid; align-content: start; gap: 20px; padding: 28px; background: var(--app-bg); color: var(--app-text-heading); }
.statuses-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.statuses-metrics article { min-height: 92px; display: grid; grid-template-columns: 24px 1fr; grid-template-rows: 1fr 1fr; align-items: center; padding: 18px; border: 1px solid var(--app-border); border-radius: var(--app-radius-lg); background: var(--color-white); }
.statuses-metrics svg { color: #6b778c; }.statuses-metrics span { color: #6b778c; font-size: .84rem; }.statuses-metrics strong { grid-column: 2; font-size: 1.5rem; }
.statuses-metrics__accent { border-color: var(--color-primary-100) !important; background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important; }.statuses-metrics__accent svg, .statuses-metrics__accent strong { color: var(--color-white); }.statuses-metrics__accent span { color: rgba(255, 255, 255, .74); }.statuses-metrics__accent strong { font-size: 1.12rem; }
.statuses-workspace { overflow: hidden; border: 1px solid var(--app-border); border-radius: var(--app-radius-lg); background: var(--color-white); }.statuses-workspace__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 20px; border-bottom: 1px solid var(--app-border); }.statuses-workspace h2 { margin: 0 0 4px; font-size: 1rem; }.statuses-workspace__toolbar span { color: #6b778c; font-size: .86rem; }
.statuses-search { position: relative; width: min(320px, 100%); }.statuses-search > svg { position: absolute; z-index: 1; top: 50%; left: 12px; transform: translateY(-50%); color: #8a96a8; pointer-events: none; }.statuses-search :deep(.p-inputtext) { width: 100%; padding-left: 38px; }
.statuses-state { min-height: 220px; display: grid; place-items: center; color: var(--app-text-muted); font-size: .86rem; font-weight: 650; text-align: center; }.statuses-groups { display: grid; gap: 18px; padding: 18px; background: var(--app-bg); }.status-scope { overflow: hidden; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); background: var(--color-white); }.status-scope__header { width: 100%; display: flex; align-items: center; gap: 14px; padding: 13px 16px; border: 0; background: #fbfcfe; color: inherit; cursor: pointer; text-align: left; }.status-scope__header:hover { background: #f5f8fc; }.status-scope__header-main, .status-scope__header-meta, .status-department > header { display: flex; align-items: center; }.status-scope__header-main { gap: 8px; font-size: .94rem; }.status-scope__header-meta { margin-left: auto; }.status-scope__header svg { color: var(--app-primary); }.status-scope__header:focus-visible { outline: 2px solid var(--app-primary); outline-offset: -2px; }.status-scope__content { border-top: 1px solid #e7edf4; }.status-scope code, .status-row code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }.status-scope__header code { color: #6d7b90; font-size: .72rem; }
.status-department + .status-department { border-top: 1px solid #edf1f5; }.status-department > header { gap: 7px; padding: 10px 16px; color: #63728a; font-size: .77rem; font-weight: 800; }.status-department > header svg { color: #8d9ab0; }.status-list { display: grid; }.status-row { display: grid; grid-template-columns: 10px minmax(170px, 1fr) auto auto; align-items: center; gap: 12px; min-height: 58px; padding: 10px 16px; border-top: 1px solid #f0f3f7; }.status-row__dot { width: 9px; height: 9px; border-radius: 50%; background: var(--status-color, #94a3b8); box-shadow: 0 0 0 4px var(--status-color-muted, #f1f5f9); }.status-row__name { min-width: 0; display: grid; gap: 3px; }.status-row__name strong { overflow: hidden; color: #25344b; font-size: .86rem; text-overflow: ellipsis; white-space: nowrap; }.status-row__name code { overflow: hidden; color: #7d8ba0; font-size: .7rem; text-overflow: ellipsis; white-space: nowrap; }.status-row__flags { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }.status-row__flags :deep(.p-tag) { font-size: .63rem; font-weight: 750; }.status-row__color { display: flex; align-items: center; gap: 8px; color: #738198; font-size: .72rem; font-weight: 750; }.status-row__color :deep(.p-colorpicker-preview) { width: 32px; height: 28px; border: 1px solid #dbe3ec; border-radius: var(--app-radius-sm); cursor: pointer; }.status-row__color :deep(.p-colorpicker-preview:disabled) { cursor: progress; opacity: var(--app-opacity-disabled); }
@media (max-width: 900px) { .statuses-admin { padding: 22px; }.statuses-metrics { grid-template-columns: repeat(2, 1fr); }.statuses-workspace__toolbar { align-items: stretch; flex-direction: column; }.statuses-search { width: 100%; } }
@media (max-width: 620px) { .statuses-admin { padding: 16px; }.statuses-metrics { gap: 8px; }.statuses-metrics article { min-height: 75px; padding: 12px; }.status-row { grid-template-columns: 10px minmax(0, 1fr) auto; }.status-row__flags { display: none; }.status-row__color > span { display: none; } }
</style>
