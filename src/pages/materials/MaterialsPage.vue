<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Box, Layers3, Plus, Settings2, Weight } from '@lucide/vue'
import Button from 'primevue/button'
import { useRoute } from 'vue-router'
import { machinesApiClient } from '@/api/machines/MachinesApiClient'
import { materialInventoryApiClient } from '@/api/material-inventory/MaterialInventoryApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { materialsAccess } from '@/constants/access'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
import { formatWeight } from '@/utils/formatting/numberUtils'
import type { MaterialRollCreatePayload, MaterialRollInstallPayload } from '@/types/material-inventory/requests/materialInventory.request.types'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import InstalledRollsPanel from './components/InstalledRollsPanel.vue'
import MaterialRollsTable from './components/MaterialRollsTable.vue'
import MaterialRollActionsDialog from './dialogs/MaterialRollActionsDialog.vue'
import MaterialRollFormDialog from './dialogs/MaterialRollFormDialog.vue'
import MaterialRollInstallDialog from './dialogs/MaterialRollInstallDialog.vue'
import { printMaterialRollLabel } from './utils/materialRollLabel'

const confirm = useAppConfirm()
const toast = useAppToast()
const route = useRoute()
const { canAccess } = useRequireAccess()
const rolls = ref<MaterialRoll[]>([])
const machines = ref<Machine[]>([])
const search = ref('')
const selectedMachineId = ref<number | null>(null)
const selectedThicknessRange = ref<string | null>(null)
const isLoading = ref(false)
const isSaving = ref(false)
const archiveMode = ref(false)
const formDialogVisible = ref(false)
const installDialogVisible = ref(false)
const actionDialogVisible = ref(false)
const editedRoll = ref<MaterialRoll | null>(null)
const rollToInstall = ref<MaterialRoll | null>(null)
const rollForAction = ref<MaterialRoll | null>(null)
const hasHandledScannedRoll = ref(false)
const canWriteMaterials = computed(() => canAccess(materialsAccess.write))
const canManageMaterials = computed(() => canAccess(materialsAccess.manage))

const availableRolls = computed(() => rolls.value.filter((roll) => roll.installedMachineId === null))
const installedRolls = computed(() => rolls.value.filter((roll) => roll.installedMachineId !== null))
const displayedRolls = computed(() => archiveMode.value ? rolls.value : availableRolls.value)
const availableWeight = computed(() => availableRolls.value.reduce((sum, roll) => sum + roll.weight, 0))
const statistics = computed(() => [
  { icon: Box, label: 'Dostępne wałki', value: availableRolls.value.length },
  { icon: Weight, label: 'Dostępna masa', value: `${formatWeight(availableWeight.value)} t` },
  { icon: Settings2, label: 'Założone obecnie', value: installedRolls.value.length },
])

onMounted(() => { void loadData() })
watch(archiveMode, () => { search.value = ''; selectedMachineId.value = null; selectedThicknessRange.value = null; void loadData() })

async function loadData(): Promise<void> {
  isLoading.value = true
  try {
    const [rollRows, machineRows] = await Promise.all([materialInventoryApiClient.getRolls(archiveMode.value), machinesApiClient.getMachines()])
    rolls.value = rollRows
    machines.value = machineRows
    openScannedRollInstall()
  } finally { isLoading.value = false }
}

function openCreateDialog(): void {
  if (!canWriteMaterials.value) return
  editedRoll.value = null
  formDialogVisible.value = true
}
function openActionsDialog(roll: MaterialRoll): void { rollForAction.value = roll; actionDialogVisible.value = true }
function openActionEdit(): void { if (canWriteMaterials.value && rollForAction.value) { editedRoll.value = rollForAction.value; formDialogVisible.value = true } }
function openActionInstall(): void { if (canWriteMaterials.value && rollForAction.value) { rollToInstall.value = rollForAction.value; installDialogVisible.value = true } }
function printRollLabel(): void { if (rollForAction.value) printMaterialRollLabel(rollForAction.value) }

function openScannedRollInstall(): void {
  if (hasHandledScannedRoll.value || route.query.install !== 'true') return

  const rollId = Number(route.query.materialRollId)
  const roll = rolls.value.find((item) => item.id === rollId)
  hasHandledScannedRoll.value = true

  if (canWriteMaterials.value && roll && !roll.archivedAt && roll.installedMachineId === null) {
    rollToInstall.value = roll
    installDialogVisible.value = true
  }
}

async function saveRoll(payload: MaterialRollCreatePayload, document: File | null): Promise<void> {
  if (!canWriteMaterials.value || isSaving.value) return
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
  if (!canWriteMaterials.value || !rollToInstall.value || isSaving.value) return
  isSaving.value = true
  try {
    await materialInventoryApiClient.installRoll(rollToInstall.value.id, payload)
    await loadData()
    installDialogVisible.value = false
    toast.success(payload.isPartial ? 'Założono część wałka' : 'Założono wałek na maszynę')
  } finally { isSaving.value = false }
}

async function archiveRoll(): Promise<void> {
  if (!canWriteMaterials.value || !rollForAction.value) return
  await materialInventoryApiClient.archiveRoll(rollForAction.value.id)
  await loadData()
  toast.success('Zarchiwizowano wałek')
}

async function unarchiveRoll(): Promise<void> {
  if (!canWriteMaterials.value || !rollForAction.value) return
  await materialInventoryApiClient.unarchiveRoll(rollForAction.value.id)
  await loadData()
  toast.success('Przywrócono wałek do rejestru')
}

function confirmDeleteRoll(roll: MaterialRoll): void {
  if (!canManageMaterials.value) return
  confirm.require({ header: 'Usunąć wałek?', message: `Wałek „${roll.number}” zostanie trwale usunięty.`, acceptLabel: 'Usuń', accept: async () => {
    await materialInventoryApiClient.deleteRoll(roll.id)
    rolls.value = rolls.value.filter((item) => item.id !== roll.id)
    toast.success('Usunięto wałek')
  } })
}

function confirmDeleteDocument(roll: MaterialRoll): void {
  if (!canWriteMaterials.value) return
  confirm.require({ header: 'Usunąć dokument?', message: `Dokument „${roll.documentOriginalName}” zostanie trwale usunięty.`, acceptLabel: 'Usuń', accept: async () => {
    const updatedRoll = await materialInventoryApiClient.deleteDocument(roll.id)
    const index = rolls.value.findIndex((item) => item.id === updatedRoll.id)
    if (index !== -1) rolls.value.splice(index, 1, updatedRoll)
    toast.success('Usunięto dokument')
  } })
}

</script>

<template>
  <main class="materials-page">
    <AppPageHeader eyebrow="Katalog" title="Materiały" :description="archiveMode ? 'Zarchiwizowane wałki materiału.' : 'Samodzielny rejestr materiału dostępnego dla maszyn.'" :icon="Layers3">
      <template #actions>
        <div class="materials-page__header-actions">
          <Button type="button" :label="archiveMode ? 'Przejdź do rejestru' : 'Pokaż archiwum'" severity="secondary" outlined @click="archiveMode = !archiveMode" />
          <Button type="button" label="Odśwież" severity="secondary" outlined :loading="isLoading" @click="loadData" />
          <Button v-if="!archiveMode && canWriteMaterials" type="button" label="Dodaj wałek" @click="openCreateDialog"><template #icon><Plus :size="16" /></template></Button>
        </div>
      </template>
    </AppPageHeader>
    <AppStatistics v-if="!archiveMode" :items="statistics" />
    <InstalledRollsPanel v-if="!archiveMode" :rolls="installedRolls" :machines="machines" :can-write="canWriteMaterials" @action="openActionsDialog" />
    <MaterialRollsTable class="materials-page__rolls-table" :class="{ 'materials-page__rolls-table--archive': archiveMode }" v-model:search="search" v-model:selected-machine-id="selectedMachineId" v-model:selected-thickness-range="selectedThicknessRange" :rolls="displayedRolls" :machines="machines" :is-loading="isLoading" :archive-mode="archiveMode" :can-write="canWriteMaterials" @action="openActionsDialog" @delete-document="confirmDeleteDocument" />
    <MaterialRollFormDialog v-model:visible="formDialogVisible" :roll="editedRoll" :machines="machines" :saving="isSaving" @save="saveRoll" />
    <MaterialRollInstallDialog v-model:visible="installDialogVisible" :roll="rollToInstall" :machines="machines" :saving="isSaving" @install="installRoll" />
    <MaterialRollActionsDialog v-model:visible="actionDialogVisible" :roll="rollForAction" :archive-view="archiveMode" :can-write="canWriteMaterials" :can-manage="canManageMaterials" @print="printRollLabel" @install="openActionInstall" @edit="openActionEdit" @archive="archiveRoll" @unarchive="unarchiveRoll" @delete="rollForAction && confirmDeleteRoll(rollForAction)" />
  </main>
</template>

<style scoped>
.materials-page { display: grid; gap: 18px; }
.materials-page__header-actions { display: flex; align-items: center; gap: 10px; }
.materials-page__rolls-table--archive { margin-top: 18px; }
@media (max-width: 720px) { .materials-page__header-actions { flex-wrap: wrap; } }
</style>
