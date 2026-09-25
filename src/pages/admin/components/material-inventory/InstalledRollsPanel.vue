<script setup lang="ts">
import { computed } from 'vue'
import { Ellipsis, Settings2 } from '@lucide/vue'
import Button from 'primevue/button'

import {
  materialRollMachineOptions,
  type MaterialRollMachine,
} from '@/constants/material-inventory/materialInventory.const'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'

const props = defineProps<{
  rolls: MaterialRoll[]
}>()
const emit = defineEmits<{
  action: [roll: MaterialRoll]
}>()

const rollsByMachine = computed(() =>
  new Map(
    materialRollMachineOptions.map((machine) => [
      machine.value,
      props.rolls.filter((roll) => roll.machine === machine.value),
    ]),
  ),
)

function getRolls(machine: MaterialRollMachine): MaterialRoll[] {
  return rollsByMachine.value.get(machine) ?? []
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
}

function formatWeight(weight: number): string {
  return new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }).format(weight)
}
</script>

<template>
  <section class="installed-rolls">
    <header class="installed-rolls__header">
      <div><p>Stan maszyn</p><h2>Aktualnie założone wałki</h2></div>
      <span>Pełne i częściowe założenia</span>
    </header>
    <div class="machine-grid">
      <article v-for="machine in materialRollMachineOptions" :key="machine.value" class="machine-card">
        <header><Settings2 :size="17" /><strong>{{ machine.label }}</strong><span>{{ getRolls(machine.value).length }}</span></header>
        <div v-if="getRolls(machine.value).length === 0" class="machine-card__empty">Brak założonego wałka</div>
        <ul v-else>
          <li v-for="roll in getRolls(machine.value)" :key="roll.id">
            <div><strong>{{ roll.number }}</strong><span>{{ formatWeight(roll.weight) }} t · od {{ formatDate(roll.installDate || roll.installedAt || roll.receivedDate) }}</span></div>
            <small v-if="roll.partialInstall">Część wałka</small>
            <Button type="button" severity="secondary" text rounded aria-label="Akcje wałka" @click="emit('action', roll)"><template #icon><Ellipsis :size="18" /></template></Button>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<style scoped>
.installed-rolls { margin-bottom: 18px; border: 1px solid #e4e9f2; border-radius: 8px; padding: 16px; background: #fff; }.installed-rolls__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 14px; }.installed-rolls__header p { margin: 0 0 3px; color: var(--app-primary); font-size: .7rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }.installed-rolls__header h2 { margin: 0; color: #1d2a40; font-size: 1rem; }.installed-rolls__header > span { color: #7a889e; font-size: .75rem; font-weight: 650; }.machine-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }.machine-card { min-width: 0; border: 1px solid #e4eaf3; border-radius: 7px; overflow: hidden; }.machine-card > header { display: flex; align-items: center; gap: 8px; padding: 11px; border-bottom: 1px solid #e9edf3; background: #f8faff; color: #33445d; }.machine-card > header svg { color: var(--app-primary); }.machine-card > header strong { font-size: .8rem; }.machine-card > header span { display: grid; place-items: center; min-width: 20px; height: 20px; margin-left: auto; border-radius: 999px; background: #e8edff; color: var(--app-primary); font-size: .68rem; font-weight: 800; }.machine-card ul { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }.machine-card li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px; }.machine-card li + li { border-top: 1px solid #eef1f5; }.machine-card li div { min-width: 0; display: grid; gap: 4px; }.machine-card li strong { color: #233149; font-size: .78rem; }.machine-card li span { overflow: hidden; color: #77869b; font-size: .69rem; text-overflow: ellipsis; white-space: nowrap; }.machine-card li small { flex: 0 0 auto; border-radius: 4px; padding: 3px 5px; background: #fff4db; color: #96620d; font-size: .62rem; font-weight: 800; }.machine-card__empty { padding: 17px 11px; color: #8b98ab; font-size: .75rem; font-weight: 650; }
@media (max-width: 1040px) { .machine-grid { grid-template-columns: 1fr; } }
</style>
