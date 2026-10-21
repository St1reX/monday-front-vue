<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Box, Expand, Plus, Settings2, Weight } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { useRoute } from 'vue-router'
import { materialInventoryApiClient } from '@/api/material-inventory/MaterialInventoryApiClient'
import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { formatWeight } from '@/utils/numberUtils'
import type { MaterialRollCreatePayload, MaterialRollInstallPayload } from '@/types/material-inventory/requests/materialInventory.request.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import InstalledRollsPanel from './components/InstalledRollsPanel.vue'
import MaterialRollsTable from './components/MaterialRollsTable.vue'
import SteelCoilViewer from './components/SteelCoilViewer.vue'
import MaterialRollActionsDialog from './dialogs/MaterialRollActionsDialog.vue'
import MaterialRollFormDialog from './dialogs/MaterialRollFormDialog.vue'
import MaterialRollInstallDialog from './dialogs/MaterialRollInstallDialog.vue'
import { printMaterialRollLabel } from './utils/materialRollLabel'

const confirm = useAppConfirm()
const toast = useAppToast()
const route = useRoute()
const rolls = ref<MaterialRoll[]>([])
const lasers = ref<Laser[]>([])
const search = ref('')
const selectedLaserId = ref<number | null>(null)
const selectedThicknessRange = ref<string | null>(null)
const isLoading = ref(false)
const isSaving = ref(false)
const archiveMode = ref(false)
const formDialogVisible = ref(false)
const installDialogVisible = ref(false)
const actionDialogVisible = ref(false)
const modelDialogVisible = ref(false)
const editedRoll = ref<MaterialRoll | null>(null)
const rollToInstall = ref<MaterialRoll | null>(null)
const rollForAction = ref<MaterialRoll | null>(null)
const isCoilModelLoading = ref(true)
const hasHandledScannedRoll = ref(false)

const availableRolls = computed(() => rolls.value.filter((roll) => roll.machine === null))
const installedRolls = computed(() => rolls.value.filter((roll) => roll.machine !== null))
const displayedRolls = computed(() => archiveMode.value ? rolls.value : availableRolls.value)
const availableWeight = computed(() => availableRolls.value.reduce((sum, roll) => sum + roll.weight, 0))
const animatedAvailableRolls = useAnimatedNumber(computed(() => availableRolls.value.length))
const animatedAvailableWeight = useAnimatedNumber(availableWeight)
const animatedInstalledRolls = useAnimatedNumber(computed(() => installedRolls.value.length))

onMounted(() => { void loadData() })
watch(archiveMode, () => { search.value = ''; selectedLaserId.value = null; selectedThicknessRange.value = null; void loadData() })

async function loadData(): Promise<void> {
  isLoading.value = true
  try {
    const [rollRows, laserRows] = await Promise.all([materialInventoryApiClient.getRolls(archiveMode.value), lasersApiClient.getLasers()])
    rolls.value = rollRows
    lasers.value = laserRows
    openScannedRollInstall()
  } finally { isLoading.value = false }
}

function openCreateDialog(): void { editedRoll.value = null; formDialogVisible.value = true }
function openActionsDialog(roll: MaterialRoll): void { rollForAction.value = roll; actionDialogVisible.value = true }
function openActionEdit(): void { if (rollForAction.value) { editedRoll.value = rollForAction.value; formDialogVisible.value = true } }
function openActionInstall(): void { if (rollForAction.value) { rollToInstall.value = rollForAction.value; installDialogVisible.value = true } }
function printRollLabel(): void { if (rollForAction.value) printMaterialRollLabel(rollForAction.value) }

function openScannedRollInstall(): void {
  if (hasHandledScannedRoll.value || route.query.install !== 'true') return

  const rollId = Number(route.query.materialRollId)
  const roll = rolls.value.find((item) => item.id === rollId)
  hasHandledScannedRoll.value = true

  if (roll && roll.machine === null) {
    rollToInstall.value = roll
    installDialogVisible.value = true
  }
}

async function saveRoll(payload: MaterialRollCreatePayload, document: File | null): Promise<void> {
  if (isSaving.value) return
  isSaving.value = true
  try {
    let savedRoll = editedRoll.value ? await materialInventoryApiClient.updateRoll(editedRoll.value.id, payload) : await materialInventoryApiClient.createRoll(payload)
    if (document) savedRoll = await materialInventoryApiClient.uploadDocument(savedRoll.id, document)
    const index = rolls.value.findIndex((roll) => roll.id === savedRoll.id)
    if (index === -1) rolls.value = [...rolls.value, savedRoll]
    else rolls.value.splice(index, 1, savedRoll)
    formDialogVisible.value = false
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
  } finally { isSaving.value = false }
}

async function archiveRoll(): Promise<void> {
  if (!rollForAction.value) return
  await materialInventoryApiClient.archiveRoll(rollForAction.value.id)
  await loadData()
  toast.success('Zarchiwizowano wałek')
}

async function unarchiveRoll(): Promise<void> {
  if (!rollForAction.value) return
  await materialInventoryApiClient.unarchiveRoll(rollForAction.value.id)
  await loadData()
  toast.success('Przywrócono wałek do rejestru')
}

function confirmDeleteRoll(roll: MaterialRoll): void {
  confirm.require({ header: 'Usunąć wałek?', message: `Wałek „${roll.number}” zostanie trwale usunięty.`, acceptLabel: 'Usuń', accept: async () => {
    await materialInventoryApiClient.deleteRoll(roll.id)
    rolls.value = rolls.value.filter((item) => item.id !== roll.id)
    toast.success('Usunięto wałek')
  } })
}

function confirmDeleteDocument(roll: MaterialRoll): void {
  confirm.require({ header: 'Usunąć dokument?', message: `Dokument „${roll.documentOriginalName}” zostanie trwale usunięty.`, acceptLabel: 'Usuń', accept: async () => {
    const updatedRoll = await materialInventoryApiClient.deleteDocument(roll.id)
    const index = rolls.value.findIndex((item) => item.id === updatedRoll.id)
    if (index !== -1) rolls.value.splice(index, 1, updatedRoll)
    toast.success('Usunięto dokument')
  } })
}

</script>

<template>
  <main class="material-inventory">
    <AdminSectionHeader eyebrow="Katalog" title="Materiały" :description="archiveMode ? 'Zarchiwizowane wałki materiału.' : 'Samodzielny rejestr materiału dostępnego dla laserów.'"><template #actions><div class="material-inventory__header-actions"><Button type="button" :label="archiveMode ? 'Przejdź do rejestru' : 'Pokaż archiwum'" severity="secondary" outlined @click="archiveMode = !archiveMode" /><Button type="button" label="Odśwież" severity="secondary" outlined :loading="isLoading" @click="loadData" /><Button v-if="!archiveMode" type="button" label="Dodaj wałek" @click="openCreateDialog"><template #icon><Plus :size="16" /></template></Button></div></template><template v-if="!archiveMode" #metrics><section class="material-inventory__overview"><div class="inventory-metrics"><article><Box :size="18" /><span>Dostępne wałki</span><strong>{{ animatedAvailableRolls }}</strong></article><article><Weight :size="18" /><span>Dostępna masa</span><strong>{{ formatWeight(animatedAvailableWeight) }} <small>t</small></strong></article><article class="inventory-metrics__accent"><Settings2 :size="18" /><span>Założone obecnie</span><strong>{{ animatedInstalledRolls }}</strong></article></div><button type="button" class="coil-card" @click="modelDialogVisible = true"><SteelCoilViewer :show-loading-status="false" @loaded="isCoilModelLoading = false" @failed="isCoilModelLoading = false" /><template v-if="!isCoilModelLoading"><span><strong>Model materiału</strong><small>Kliknij, aby otworzyć podgląd 3D</small></span><Expand :size="17" /></template><span v-else class="coil-card__loading">Ładowanie modelu…</span></button></section></template></AdminSectionHeader>
    <InstalledRollsPanel v-if="!archiveMode" :rolls="installedRolls" @action="openActionsDialog" />
    <MaterialRollsTable class="material-inventory__rolls-table" :class="{ 'material-inventory__rolls-table--archive': archiveMode }" v-model:search="search" v-model:selected-laser-id="selectedLaserId" v-model:selected-thickness-range="selectedThicknessRange" :rolls="displayedRolls" :lasers="lasers" :is-loading="isLoading" :archive-mode="archiveMode" @action="openActionsDialog" @delete-document="confirmDeleteDocument" />
    <MaterialRollFormDialog v-model:visible="formDialogVisible" :roll="editedRoll" :lasers="lasers" :saving="isSaving" @save="saveRoll" />
    <MaterialRollInstallDialog v-model:visible="installDialogVisible" :roll="rollToInstall" :saving="isSaving" @install="installRoll" />
    <MaterialRollActionsDialog v-model:visible="actionDialogVisible" :roll="rollForAction" :archive-view="archiveMode" @print="printRollLabel" @install="openActionInstall" @edit="openActionEdit" @archive="archiveRoll" @unarchive="unarchiveRoll" @delete="rollForAction && confirmDeleteRoll(rollForAction)" />
    <Dialog v-model:visible="modelDialogVisible" modal :draggable="false" :style="{ width: 'min(920px, calc(100vw - 24px))' }"><template #header><strong>Wałek blachy</strong></template><div class="model-dialog"><SteelCoilViewer interactive /><p>Przeciągnij, aby obrócić model; przewijaj, aby przybliżyć.</p></div></Dialog>
  </main>
</template>

<style scoped>
.material-inventory { min-height: 100vh; padding: 28px; background: #f6f8fb; }.material-inventory__header { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 20px; }.material-inventory__header-actions { display: flex; align-items: center; gap: 10px; }.material-inventory__header p { margin: 0 0 4px; color: var(--app-primary); font-size: .75rem; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }.material-inventory__header h1 { margin: 0; color: #13213a; font-size: 1.7rem; letter-spacing: -.035em; }.material-inventory__header span { display: block; margin-top: 7px; color: var(--app-text-muted); font-size: .9rem; }.material-inventory__overview { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; margin-bottom: 18px; }.material-inventory__rolls-table--archive { margin-top: 18px; }.inventory-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }.inventory-metrics article { min-height: 112px; display: grid; align-content: center; gap: 7px; border: 1px solid #e4e9f2; border-radius: 8px; padding: 16px; background: #fff; }.inventory-metrics svg { color: var(--app-primary); }.inventory-metrics span { color: #65738a; font-size: .78rem; font-weight: 750; }.inventory-metrics strong { color: #172033; font-size: 1.35rem; }.inventory-metrics small { font-size: .75rem; }.coil-card { position: relative; min-height: 112px; overflow: hidden; display: grid; grid-template-columns: 118px 1fr auto; align-items: center; gap: 10px; border: 1px solid #dbe3f1; border-radius: 8px; padding: 0 16px 0 4px; background: linear-gradient(135deg, #fff, #eef2ff); color: #16233c; text-align: left; cursor: pointer; }.coil-card:hover { border-color: #aebce3; }.coil-card :deep(.steel-coil-viewer) { height: 112px; min-height: 112px; }.coil-card span { display: grid; gap: 4px; }.coil-card .coil-card__loading { position: absolute; inset: 0; z-index: 2; display: grid; place-items: center; margin: 0; color: #65738a; font-size: .76rem; font-weight: 700; pointer-events: none; }.coil-card strong { font-size: .86rem; }.coil-card small { color: #6b7890; font-size: .72rem; line-height: 1.3; }.model-dialog { height: min(65vh, 620px); display: grid; grid-template-rows: 1fr auto; gap: 8px; }.model-dialog p { margin: 0; color: #75849a; font-size: .78rem; text-align: center; } @media (max-width: 1040px) { .material-inventory__overview { grid-template-columns: 1fr; }.coil-card { min-height: 96px; }.coil-card :deep(.steel-coil-viewer) { height: 96px; min-height: 96px; } } @media (max-width: 680px) { .material-inventory { padding: 18px; }.material-inventory__header { align-items: stretch; flex-direction: column; }.material-inventory__header-actions { justify-content: flex-end; }.inventory-metrics { grid-template-columns: 1fr; } }
.inventory-metrics article { animation: inventory-metric-enter .42s ease-out both; }
.inventory-metrics article:nth-child(2) { animation-delay: .06s; }
.inventory-metrics article:nth-child(3) { animation-delay: .12s; }
.inventory-metrics__accent { border-color: #dfe4ff !important; background: linear-gradient(135deg, #121f68, #3546a9) !important; }
.inventory-metrics__accent svg, .inventory-metrics__accent span, .inventory-metrics__accent strong, .inventory-metrics__accent small { color: #fff; }
.inventory-metrics__accent span { color: rgba(255, 255, 255, .74); }
@keyframes inventory-metric-enter { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
</style>
