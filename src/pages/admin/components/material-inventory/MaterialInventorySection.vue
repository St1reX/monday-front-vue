<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Box, Expand, FileText, Pencil, Plus, Search, Settings2, Trash2, Weight, X } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { materialInventoryApiClient } from '@/api/material-inventory/MaterialInventoryApiClient'
import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import {
  materialRollMachineOptions,
  type MaterialRollMachine,
} from '@/constants/material-inventory/materialInventory.const'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import type {
  MaterialRollCreatePayload,
  MaterialRollInstallPayload,
} from '@/types/material-inventory/requests/materialInventory.request.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import MaterialRollFormDialog from './MaterialRollFormDialog.vue'
import MaterialRollInstallDialog from './MaterialRollInstallDialog.vue'
import SteelCoilViewer from './SteelCoilViewer.vue'

const confirm = useAppConfirm()
const toast = useAppToast()
const rolls = ref<MaterialRoll[]>([])
const lasers = ref<Laser[]>([])
const search = ref('')
const selectedLaserId = ref<number | null>(null)
const isLoading = ref(false)
const isSaving = ref(false)
const dialogVisible = ref(false)
const modelDialogVisible = ref(false)
const editedRoll = ref<MaterialRoll | null>(null)
const installDialogVisible = ref(false)
const rollToInstall = ref<MaterialRoll | null>(null)

const availableRolls = computed(() => rolls.value.filter((roll) => roll.machine === null))
const installedRolls = computed(() => rolls.value.filter((roll) => roll.machine !== null))

const filteredRolls = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('pl-PL')
  return availableRolls.value.filter((roll) => {
    const matchesLaser = selectedLaserId.value === null || roll.laserId === selectedLaserId.value
    if (!matchesLaser) return false
    if (!query) return true

    return [roll.number, roll.grade, roll.laserName, roll.width, roll.thickness]
      .filter((value) => value !== null)
      .some((value) => String(value).toLocaleLowerCase('pl-PL').includes(query))
  })
})
const totalWeight = computed(() => availableRolls.value.reduce((sum, roll) => sum + roll.weight, 0))

onMounted(() => { void loadData() })

async function loadData(): Promise<void> {
  isLoading.value = true
  try {
    const [rollRows, laserRows] = await Promise.all([
      materialInventoryApiClient.getRolls(),
      lasersApiClient.getLasers(),
    ])
    rolls.value = rollRows
    lasers.value = laserRows
  } finally {
    isLoading.value = false
  }
}

function openCreateDialog(): void { editedRoll.value = null; dialogVisible.value = true }
function openEditDialog(roll: MaterialRoll): void { editedRoll.value = roll; dialogVisible.value = true }
function openInstallDialog(roll: MaterialRoll): void { rollToInstall.value = roll; installDialogVisible.value = true }

async function saveRoll(payload: MaterialRollCreatePayload, document: File | null): Promise<void> {
  if (isSaving.value) return
  isSaving.value = true
  try {
    let savedRoll = editedRoll.value
      ? await materialInventoryApiClient.updateRoll(editedRoll.value.id, payload)
      : await materialInventoryApiClient.createRoll(payload)
    if (document) {
      savedRoll = await materialInventoryApiClient.uploadDocument(savedRoll.id, document)
    }
    const index = rolls.value.findIndex((roll) => roll.id === savedRoll.id)
    if (index === -1) rolls.value = [...rolls.value, savedRoll]
    else rolls.value.splice(index, 1, savedRoll)
    dialogVisible.value = false
    toast.success(editedRoll.value ? 'Zapisano wałek' : 'Dodano wałek')
  } finally { isSaving.value = false }
}

async function installRoll(payload: MaterialRollInstallPayload): Promise<void> {
  if (!rollToInstall.value || isSaving.value) return
  isSaving.value = true
  try {
    await materialInventoryApiClient.installRoll(rollToInstall.value.id, payload)
    await loadData()
    installDialogVisible.value = false
    toast.success(payload.isPartial ? 'Założono część wałka' : 'Założono wałek na maszynę')
  } finally {
    isSaving.value = false
  }
}

function confirmDeleteDocument(roll: MaterialRoll): void {
  confirm.require({
    header: 'Usunąć dokument?',
    message: `Dokument „${roll.documentOriginalName}” zostanie trwale usunięty.`,
    acceptLabel: 'Usuń',
    accept: async () => {
      const updatedRoll = await materialInventoryApiClient.deleteDocument(roll.id)
      replaceRoll(updatedRoll)
      toast.success('Usunięto dokument')
    },
  })
}

function replaceRoll(updatedRoll: MaterialRoll): void {
  const index = rolls.value.findIndex((roll) => roll.id === updatedRoll.id)
  if (index !== -1) rolls.value.splice(index, 1, updatedRoll)
}

function getLaserBadgeClass(laserName: string): string {
  const normalizedName = laserName.toLocaleLowerCase('pl-PL')
  if (normalizedName.includes('tomek')) return 'laser-badge--tomek'
  if (normalizedName.includes('kamionka')) return 'laser-badge--kamionka'
  if (normalizedName.includes('groszek')) return 'laser-badge--groszek'
  return 'laser-badge--default'
}

function getInstalledRolls(machine: MaterialRollMachine): MaterialRoll[] {
  return installedRolls.value.filter((roll) => roll.machine === machine)
}

function confirmDeleteRoll(roll: MaterialRoll): void {
  confirm.require({
    header: 'Usunąć wałek?',
    message: `Wałek „${roll.number}” zostanie trwale usunięty.`,
    acceptLabel: 'Usuń',
    accept: async () => {
      await materialInventoryApiClient.deleteRoll(roll.id)
      rolls.value = rolls.value.filter((item) => item.id !== roll.id)
      toast.success('Usunięto wałek')
    },
  })
}

function formatWeight(weight: number): string {
  return new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }).format(weight)
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
}
</script>

<template>
  <main class="material-inventory">
    <header class="material-inventory__header">
      <div>
        <p>Materiały</p>
        <h1>Wałki blachy</h1>
        <span>Samodzielny rejestr materiału dostępnego dla laserów.</span>
      </div>
      <div class="material-inventory__header-actions">
        <Button type="button" label="Odśwież" severity="secondary" outlined :loading="isLoading" @click="loadData" />
        <Button type="button" label="Dodaj wałek" @click="openCreateDialog"><template #icon><Plus :size="16" /></template></Button>
      </div>
    </header>

    <section class="material-inventory__overview">
      <div class="inventory-metrics">
        <article><Box :size="18" /><span>Dostępne wałki</span><strong>{{ availableRolls.length }}</strong></article>
        <article><Weight :size="18" /><span>Dostępna masa</span><strong>{{ formatWeight(totalWeight) }} <small>t</small></strong></article>
        <article><Settings2 :size="18" /><span>Założone obecnie</span><strong>{{ installedRolls.length }}</strong></article>
      </div>
      <button type="button" class="coil-card" @click="modelDialogVisible = true">
        <SteelCoilViewer />
        <span><strong>Model materiału</strong><small>Kliknij, aby otworzyć podgląd 3D</small></span>
        <Expand :size="17" />
      </button>
    </section>

    <section class="installed-rolls">
      <header class="installed-rolls__header">
        <div><p>Stan maszyn</p><h2>Aktualnie założone wałki</h2></div>
        <span>Pełne i częściowe założenia</span>
      </header>
      <div class="machine-grid">
        <article v-for="machine in materialRollMachineOptions" :key="machine.value" class="machine-card">
          <header><Settings2 :size="17" /><strong>{{ machine.label }}</strong><span>{{ getInstalledRolls(machine.value).length }}</span></header>
          <div v-if="getInstalledRolls(machine.value).length === 0" class="machine-card__empty">Brak założonego wałka</div>
          <ul v-else>
            <li v-for="roll in getInstalledRolls(machine.value)" :key="roll.id">
              <div><strong>{{ roll.number }}</strong><span>{{ formatWeight(roll.weight) }} t · od {{ formatDate(roll.installDate || roll.installedAt || roll.receivedDate) }}</span></div>
              <small v-if="roll.partialInstall">Część wałka</small>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <section class="rolls-panel">
      <div class="rolls-panel__toolbar">
        <div class="rolls-panel__filters">
          <label class="rolls-search"><Search :size="16" /><InputText v-model="search" placeholder="Szukaj po numerze, gatunku lub laserze" /></label>
          <Select
            v-model="selectedLaserId"
            class="rolls-laser-filter"
            :options="lasers"
            option-label="name"
            option-value="id"
            placeholder="Wszystkie lasery"
            show-clear
          />
        </div>
      </div>
      <div v-if="isLoading" class="rolls-state">Ładowanie wałków…</div>
      <div v-else-if="filteredRolls.length === 0" class="rolls-state"><Box :size="28" /><strong>Brak wałków do wyświetlenia.</strong></div>
      <div v-else class="rolls-table-wrap">
        <table class="rolls-table">
          <thead><tr><th>Numer wałka</th><th>Twardość</th><th>Wymiary</th><th>Waga</th><th>Laser</th><th>Dokument</th><th>Przyjęcie</th><th aria-label="Akcje" /></tr></thead>
          <tbody>
            <tr v-for="roll in filteredRolls" :key="roll.id">
              <td><strong>{{ roll.number }}</strong></td>
              <td><small>Twardość: {{ roll.hardness }}</small></td>
              <td>{{ roll.width }} × {{ roll.thickness }} mm</td>
              <td><strong>{{ formatWeight(roll.weight) }} t</strong></td>
              <td><Tag :value="roll.laserName" :class="['laser-badge', getLaserBadgeClass(roll.laserName)]" /></td>
              <td>
                <div v-if="roll.documentPath" class="roll-document">
                  <a :href="resolveBackendAssetUrl(roll.documentPath)" target="_blank" rel="noopener noreferrer" :title="roll.documentOriginalName || 'Otwórz dokument'">
                    <FileText :size="15" />
                    <span>{{ roll.documentOriginalName }}</span>
                  </a>
                  <Button type="button" severity="secondary" text rounded aria-label="Usuń dokument" @click="confirmDeleteDocument(roll)"><template #icon><X :size="14" /></template></Button>
                </div>
                <span v-else class="roll-document--empty">Brak</span>
              </td>
              <td>{{ formatDate(roll.receivedDate) }}</td>
              <td class="rolls-table__actions"><Button type="button" label="Załóż" severity="secondary" text @click="openInstallDialog(roll)"><template #icon><Settings2 :size="15" /></template></Button><Button type="button" severity="secondary" text rounded aria-label="Edytuj wałek" @click="openEditDialog(roll)"><template #icon><Pencil :size="16" /></template></Button><Button type="button" severity="danger" text rounded aria-label="Usuń wałek" @click="confirmDeleteRoll(roll)"><template #icon><Trash2 :size="16" /></template></Button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <MaterialRollFormDialog v-model:visible="dialogVisible" :roll="editedRoll" :lasers="lasers" :saving="isSaving" @save="saveRoll" />
    <MaterialRollInstallDialog v-model:visible="installDialogVisible" :roll="rollToInstall" :saving="isSaving" @install="installRoll" />
    <Dialog v-model:visible="modelDialogVisible" modal :draggable="false" :style="{ width: 'min(920px, calc(100vw - 24px))' }">
      <template #header><strong>Wałek blachy</strong></template>
      <div class="model-dialog"><SteelCoilViewer interactive /><p>Przeciągnij, aby obrócić model; przewijaj, aby przybliżyć.</p></div>
    </Dialog>
  </main>
</template>

<style scoped>
.material-inventory { min-height: 100vh; padding: 28px; background: #f6f8fb; }
.material-inventory__header { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 20px; }
.material-inventory__header-actions { display: flex; align-items: center; gap: 10px; }
.material-inventory__header p { margin: 0 0 4px; color: var(--app-primary); font-size: .75rem; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }
.material-inventory__header h1 { margin: 0; color: #13213a; font-size: 1.7rem; letter-spacing: -.035em; }
.material-inventory__header span { display: block; margin-top: 7px; color: var(--app-text-muted); font-size: .9rem; }
.material-inventory__overview { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; margin-bottom: 18px; }
.inventory-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.inventory-metrics article { min-height: 112px; display: grid; align-content: center; gap: 7px; border: 1px solid #e4e9f2; border-radius: 8px; padding: 16px; background: #fff; }
.inventory-metrics svg { color: var(--app-primary); }.inventory-metrics span { color: #65738a; font-size: .78rem; font-weight: 750; }.inventory-metrics strong { color: #172033; font-size: 1.35rem; }.inventory-metrics small { font-size: .75rem; }
.coil-card { position: relative; min-height: 112px; overflow: hidden; display: grid; grid-template-columns: 118px 1fr auto; align-items: center; gap: 10px; border: 1px solid #dbe3f1; border-radius: 8px; padding: 0 16px 0 4px; background: linear-gradient(135deg, #fff, #eef2ff); color: #16233c; text-align: left; cursor: pointer; }.coil-card:hover { border-color: #aebce3; }.coil-card :deep(.steel-coil-viewer) { height: 112px; min-height: 112px; }.coil-card span { display: grid; gap: 4px; }.coil-card strong { font-size: .86rem; }.coil-card small { color: #6b7890; font-size: .72rem; line-height: 1.3; }
.installed-rolls { margin-bottom: 18px; border: 1px solid #e4e9f2; border-radius: 8px; padding: 16px; background: #fff; }.installed-rolls__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 14px; }.installed-rolls__header p { margin: 0 0 3px; color: var(--app-primary); font-size: .7rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }.installed-rolls__header h2 { margin: 0; color: #1d2a40; font-size: 1rem; }.installed-rolls__header > span { color: #7a889e; font-size: .75rem; font-weight: 650; }.machine-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }.machine-card { min-width: 0; border: 1px solid #e4eaf3; border-radius: 7px; overflow: hidden; }.machine-card > header { display: flex; align-items: center; gap: 8px; padding: 11px; border-bottom: 1px solid #e9edf3; background: #f8faff; color: #33445d; }.machine-card > header svg { color: var(--app-primary); }.machine-card > header strong { font-size: .8rem; }.machine-card > header span { display: grid; place-items: center; min-width: 20px; height: 20px; margin-left: auto; border-radius: 999px; background: #e8edff; color: var(--app-primary); font-size: .68rem; font-weight: 800; }.machine-card ul { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }.machine-card li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px; }.machine-card li + li { border-top: 1px solid #eef1f5; }.machine-card li div { min-width: 0; display: grid; gap: 4px; }.machine-card li strong { color: #233149; font-size: .78rem; }.machine-card li span { overflow: hidden; color: #77869b; font-size: .69rem; text-overflow: ellipsis; white-space: nowrap; }.machine-card li small { flex: 0 0 auto; border-radius: 4px; padding: 3px 5px; background: #fff4db; color: #96620d; font-size: .62rem; font-weight: 800; }.machine-card__empty { padding: 17px 11px; color: #8b98ab; font-size: .75rem; font-weight: 650; }
.rolls-panel { overflow: hidden; border: 1px solid #e4e9f2; border-radius: 8px; background: #fff; }.rolls-panel__toolbar { display: flex; gap: 14px; padding: 14px; border-bottom: 1px solid #e4e9f2; }.rolls-panel__filters { display: flex; align-items: center; gap: 10px; width: min(650px, 100%); }.rolls-search { position: relative; flex: 1 1 auto; }.rolls-search svg { position: absolute; z-index: 1; top: 50%; left: 12px; transform: translateY(-50%); color: #7c8ba1; }.rolls-search :deep(.p-inputtext) { width: 100%; padding-left: 38px; }.rolls-laser-filter { flex: 0 0 220px; }
.rolls-table-wrap { overflow: auto; }.rolls-table { width: 100%; min-width: 1080px; border-collapse: collapse; }.rolls-table th { padding: 12px 16px; color: #75849a; font-size: .7rem; font-weight: 800; letter-spacing: .025em; text-align: left; text-transform: uppercase; }.rolls-table td { padding: 14px 16px; border-top: 1px solid #eef1f5; color: #45556c; font-size: .82rem; font-weight: 600; white-space: nowrap; }.rolls-table td > strong { color: #172033; }.rolls-table td small { display: block; margin-top: 5px; color: #8491a4; font-size: .7rem; }.rolls-table :deep(.p-tag) { font-size: .68rem; font-weight: 750; }.rolls-table :deep(.laser-badge) { border: 1px solid transparent; }.rolls-table :deep(.laser-badge--groszek) { border-color: #9be3ce; background: #e7fbf4; color: #0c6e51; }.rolls-table :deep(.laser-badge--kamionka) { border-color: #f6cf85; background: #fff5dc; color: #98600a; }.rolls-table :deep(.laser-badge--tomek) { border-color: #d0b6f5; background: #f4eeff; color: #6439a4; }.rolls-table :deep(.laser-badge--default) { border-color: #b8c9ef; background: #edf3ff; color: #345b9e; }.rolls-table__actions { width: 164px; }.rolls-state { min-height: 240px; display: grid; place-content: center; gap: 9px; color: #7b899d; font-size: .85rem; text-align: center; }.rolls-state strong { color: #4b5a71; }
.roll-document { display: flex; align-items: center; gap: 3px; max-width: 190px; }.roll-document a { min-width: 0; display: flex; align-items: center; gap: 6px; color: var(--app-primary); text-decoration: none; }.roll-document a:hover { text-decoration: underline; }.roll-document a span { overflow: hidden; text-overflow: ellipsis; }.roll-document--empty { color: #94a0b1; font-size: .76rem; }
.model-dialog { height: min(65vh, 620px); display: grid; grid-template-rows: 1fr auto; gap: 8px; }.model-dialog p { margin: 0; color: #75849a; font-size: .78rem; text-align: center; }
@media (max-width: 1040px) { .material-inventory__overview { grid-template-columns: 1fr; }.coil-card { min-height: 96px; }.coil-card :deep(.steel-coil-viewer) { height: 96px; min-height: 96px; }.machine-grid { grid-template-columns: 1fr; } }
@media (max-width: 680px) { .material-inventory { padding: 18px; }.material-inventory__header { align-items: stretch; flex-direction: column; }.material-inventory__header-actions { justify-content: flex-end; }.inventory-metrics { grid-template-columns: 1fr; }.rolls-panel__toolbar, .rolls-panel__filters { align-items: stretch; flex-direction: column; }.rolls-panel__filters { width: 100%; }.rolls-laser-filter { flex-basis: auto; width: 100%; } }
</style>
