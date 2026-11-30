<script setup lang="ts">
import { computed } from 'vue'
import { formatShortDate as formatDate } from '@/utils/date/formatDate'
import { formatWeight } from '@/utils/formatting/numberUtils'
import { Ellipsis, Settings2 } from '@lucide/vue'
import Button from 'primevue/button'

import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'

const props = defineProps<{
  canWrite: boolean
  rolls: MaterialRoll[]
  machines: Machine[]
}>()
const emit = defineEmits<{
  action: [roll: MaterialRoll]
}>()

const visibleMachines = computed(() => props.machines.filter(
  (machine) => machine.active || props.rolls.some((roll) => roll.installedMachineId === machine.id),
))

const rollsByMachine = computed(() =>
  new Map(
    visibleMachines.value.map((machine) => [
      machine.id,
      props.rolls.filter((roll) => roll.installedMachineId === machine.id),
    ]),
  ),
)

function getRolls(machine: number): MaterialRoll[] {
  return rollsByMachine.value.get(machine) ?? []
}

</script>

<template>
  <section class="installed-rolls">
    <header class="installed-rolls__header">
      <div><p>Stan maszyn</p><h2>Aktualnie założone wałki</h2></div>
      <span>Pełne i częściowe założenia</span>
    </header>
    <div class="machine-grid">
      <article v-for="machine in visibleMachines" :key="machine.id" class="machine-card">
        <header><Settings2 :size="17" /><strong>{{ machine.name }}</strong><span>{{ getRolls(machine.id).length }}</span></header>
        <div v-if="getRolls(machine.id).length === 0" class="machine-card__empty">Brak założonego wałka</div>
        <ul v-else>
          <li v-for="roll in getRolls(machine.id)" :key="roll.id">
            <div>
              <strong>{{ roll.number }}</strong>
              <span>Przeznaczenie: {{ roll.assignedMachineName }}</span>
              <span>{{ formatWeight(roll.weight) }} t · od {{ formatDate(roll.installDate || roll.installedAt || roll.receivedDate) }}</span>
            </div>
            <small v-if="roll.partialInstall">Część wałka</small>
            <Button v-if="canWrite" type="button" severity="secondary" text rounded aria-label="Akcje wałka" @click="emit('action', roll)"><template #icon><Ellipsis :size="18" /></template></Button>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<style scoped>
.installed-rolls { margin-bottom: 18px; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); padding: 16px; background: var(--app-surface); }
.installed-rolls__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.installed-rolls__header p { margin: 0 0 3px; color: var(--app-primary); font-size: .7rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
.installed-rolls__header h2 { margin: 0; color: var(--app-text-heading); font-size: 1rem; }
.installed-rolls__header > span { color: var(--app-text-muted); font-size: .75rem; font-weight: 650; }
.machine-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.machine-card { min-width: 0; border: 1px solid var(--app-border); border-radius: var(--app-radius-sm); overflow: hidden; }
.machine-card > header { display: flex; align-items: center; gap: 8px; padding: 11px; border-bottom: 1px solid var(--app-border); background: var(--app-surface-tinted); color: var(--app-text-soft); }
.machine-card > header svg { color: var(--app-primary); }
.machine-card > header strong { font-size: .8rem; }
.machine-card > header span { display: grid; place-items: center; min-width: 20px; height: 20px; margin-left: auto; border-radius: var(--app-radius-pill); background: var(--app-primary-bg); color: var(--app-primary); font-size: .68rem; font-weight: 800; }
.machine-card ul { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }
.machine-card li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px; }
.machine-card li + li { border-top: 1px solid var(--app-border); }
.machine-card li div { min-width: 0; display: grid; gap: 4px; }
.machine-card li strong { color: var(--app-text-heading); font-size: .78rem; }
.machine-card li span { overflow: hidden; color: var(--app-text-muted); font-size: .69rem; text-overflow: ellipsis; white-space: nowrap; }
.machine-card li small { flex: 0 0 auto; border-radius: 4px; padding: 3px 5px; background: var(--app-warning-bg); color: var(--app-warning-strong); font-size: .62rem; font-weight: 800; }
.machine-card__empty { padding: 17px 11px; color: var(--app-text-muted); font-size: .75rem; font-weight: 650; }
@media (max-width: 1040px) { .machine-grid { grid-template-columns: 1fr; } }
</style>
