<script setup lang="ts">
import { computed } from 'vue'
import { Box, Ellipsis, FileText, Search, X } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import { formatShortDate as formatDate } from '@/utils/date/formatDate'
import { formatWeight } from '@/utils/formatting/numberUtils'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'

const search = defineModel<string>('search', { required: true })
const selectedMachineId = defineModel<number | null>('selectedMachineId', { required: true })
const selectedThicknessRange = defineModel<string | null>('selectedThicknessRange', {
  required: true,
})
const props = defineProps<{
  rolls: MaterialRoll[]
  machines: Machine[]
  isLoading: boolean
  archiveMode: boolean
  canWrite: boolean
}>()
const emit = defineEmits<{
  action: [roll: MaterialRoll]
  deleteDocument: [roll: MaterialRoll]
}>()

const thicknessRangeOptions = [
  { label: '0,7–0,9 mm', value: '0.7-0.9' },
  { label: '0,9–1,2 mm', value: '0.9-1.2' },
  { label: '1,2–1,6 mm', value: '1.2-1.6' },
]

const filteredRolls = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('pl-PL')

  return props.rolls.filter((roll) => {
    if (selectedMachineId.value !== null && roll.assignedMachineId !== selectedMachineId.value) return false
    if (selectedThicknessRange.value) {
      const [minimumThickness, maximumThickness] = selectedThicknessRange.value
        .split('-')
        .map(Number)
      if (minimumThickness === undefined || maximumThickness === undefined) return false
      if (roll.thickness < minimumThickness || roll.thickness > maximumThickness) return false
    }
    if (!query) return true

    return [roll.number, roll.grade, roll.assignedMachineName, roll.installedMachineName, roll.width, roll.thickness]
      .filter((value) => value !== null)
      .some((value) => String(value).toLocaleLowerCase('pl-PL').includes(query))
  })
})

function getHardnessBadgeStyle(hardness: number): Record<string, string> {
  const normalizedHardness = Math.min(Math.max((hardness - 1) / 14, 0), 1)
  const hue = Math.round(120 * (1 - normalizedHardness))

  return {
    backgroundColor: `hsl(${hue} 75% 92%)`,
    borderColor: `hsl(${hue} 65% 72%)`,
    color: `hsl(${hue} 65% 25%)`,
  }
}
</script>

<template>
  <section class="rolls-panel">
    <div class="rolls-panel__toolbar">
      <div class="rolls-panel__filters">
        <label class="rolls-search"
          ><Search :size="16" /><InputText
            v-model="search"
            placeholder="Szukaj po numerze, gatunku lub maszynie"
        /></label>
        <Select
          v-model="selectedMachineId"
          class="rolls-machine-filter"
          :options="machines"
          option-label="name"
          option-value="id"
          placeholder="Przeznaczenie: wszystkie maszyny"
          aria-label="Filtr przeznaczenia wałka"
          show-clear
        />
        <Select
          v-model="selectedThicknessRange"
          class="rolls-thickness-filter"
          :options="thicknessRangeOptions"
          option-label="label"
          option-value="value"
          placeholder="Wszystkie grubości"
          show-clear
        />
      </div>
    </div>
    <div v-if="isLoading" class="rolls-state">Ładowanie wałków…</div>
    <div v-else-if="filteredRolls.length === 0" class="rolls-state">
      <Box :size="28" /><strong>{{
        archiveMode ? 'Archiwum jest puste.' : 'Brak wałków do wyświetlenia.'
      }}</strong>
    </div>
    <div v-else class="rolls-table-wrap">
      <table class="rolls-table">
        <thead>
          <tr>
            <th>Numer wałka</th>
            <th>Twardość</th>
            <th>Wymiary</th>
            <th>Waga</th>
            <th>Przeznaczenie</th>
            <th v-if="archiveMode">Faktyczne założenie</th>
            <th>Dokument</th>
            <th>Przyjęcie</th>
            <th aria-label="Akcje" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="roll in filteredRolls" :key="roll.id">
            <td>
              <strong>{{ roll.number }}</strong>
            </td>
            <td>
              <Tag
                :value="`${roll.hardness} HW`"
                class="hardness-badge"
                :style="getHardnessBadgeStyle(roll.hardness)"
              />
            </td>
            <td>{{ roll.width }} × {{ roll.thickness }} mm</td>
            <td>
              <strong>{{ formatWeight(roll.weight) }} t</strong>
            </td>
            <td>
              <Tag
                :value="roll.assignedMachineName"
                class="machine-badge"
                :style="{ '--machine-color': roll.assignedMachineColor || 'var(--app-default-entity-color)' }"
              />
            </td>
            <td v-if="archiveMode">
              <strong>{{ roll.installedMachineName ?? 'Nie założono' }}</strong>
              <small v-if="roll.installDate || roll.installedAt">{{ formatDate(roll.installDate || roll.installedAt) }}</small>
            </td>
            <td>
              <div v-if="roll.documentPath" class="roll-document">
                <a
                  :href="resolveBackendAssetUrl(roll.documentPath)"
                  target="_blank"
                  rel="noopener noreferrer"
                  :title="roll.documentOriginalName || 'Otwórz dokument'"
                  ><FileText :size="15" /><span>{{ roll.documentOriginalName }}</span></a
                ><Button
                  v-if="canWrite && !archiveMode && roll.installedMachineId === null"
                  type="button"
                  severity="secondary"
                  text
                  rounded
                  aria-label="Usuń dokument"
                  @click="emit('deleteDocument', roll)"
                  ><template #icon><X :size="14" /></template
                ></Button>
              </div>
              <span v-else class="roll-document--empty">Brak</span>
            </td>
            <td>{{ formatDate(roll.receivedDate) }}</td>
            <td class="rolls-table__actions">
              <Button
                type="button"
                severity="secondary"
                text
                rounded
                aria-label="Akcje wałka"
                @click="emit('action', roll)"
                ><template #icon><Ellipsis :size="19" /></template
              ></Button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.rolls-panel {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.rolls-panel__toolbar {
  display: flex;
  gap: 14px;
  padding: 14px;
  border-bottom: 1px solid var(--app-border);
}
.rolls-panel__filters {
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(870px, 100%);
}
.rolls-search {
  position: relative;
  flex: 1 1 auto;
}
.rolls-search svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: var(--app-text-muted);
}
.rolls-search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 38px;
}
.rolls-machine-filter,
.rolls-thickness-filter {
  flex: 0 0 220px;
}
.rolls-table-wrap {
  overflow: auto;
}
.rolls-table {
  width: 100%;
  min-width: 1080px;
  border-collapse: collapse;
}
.rolls-table th {
  padding: 12px 16px;
  color: #75849a;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.025em;
  text-align: left;
  text-transform: uppercase;
}
.rolls-table td {
  padding: 14px 16px;
  border-top: 1px solid #eef1f5;
  color: #45556c;
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
}
.rolls-table td > strong {
  color: var(--app-text-heading);
}
.rolls-table td small {
  display: block;
  margin-top: 5px;
  color: #8491a4;
  font-size: 0.7rem;
}
.rolls-table :deep(.p-tag) {
  font-size: 0.68rem;
  font-weight: 750;
}
.rolls-table :deep(.machine-badge),
.rolls-table :deep(.hardness-badge) {
  border: 1px solid transparent;
}
.rolls-table :deep(.machine-badge) {
  background-color: color-mix(in srgb, var(--machine-color) 12%, var(--color-white));
  border-color: color-mix(in srgb, var(--machine-color) 35%, var(--color-white));
  color: var(--machine-color);
}
.rolls-table__actions {
  width: 64px;
}
.rolls-state {
  min-height: 240px;
  display: grid;
  place-content: center;
  gap: 9px;
  color: #7b899d;
  font-size: 0.85rem;
  text-align: center;
}
.rolls-state strong {
  color: #4b5a71;
}
.roll-document {
  display: flex;
  align-items: center;
  gap: 3px;
  max-width: 190px;
}
.roll-document a {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--app-primary);
  text-decoration: none;
}
.roll-document a:hover {
  text-decoration: underline;
}
.roll-document a span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.roll-document--empty {
  color: #94a0b1;
  font-size: 0.76rem;
}
@media (max-width: 680px) {
  .rolls-panel__toolbar,
  .rolls-panel__filters {
    align-items: stretch;
    flex-direction: column;
  }
  .rolls-panel__filters {
    width: 100%;
  }
  .rolls-machine-filter,
  .rolls-thickness-filter {
    flex-basis: auto;
    width: 100%;
  }
}
</style>
