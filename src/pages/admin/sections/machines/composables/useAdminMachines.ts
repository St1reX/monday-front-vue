import { computed, onMounted, ref, watch } from 'vue'

import { machinesApiClient } from '@/api/machines/MachinesApiClient'
import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { MachineInput } from '@/types/machines/requests/machines.request.types'
import type { Machine, MachineType } from '@/types/machines/responses/machines.response.types'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'

export function useAdminMachines() {
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const machines = ref<Machine[]>([])
  const selectedType = ref<MachineType | null>(null)
  watch(selectedType, () => { void loadMachines() })
  const productionSites = ref<LocationResponse[]>([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const dialogVisible = ref(false)
  const editedMachine = ref<Machine | null>(null)

  const activeMachinesCount = computed(() => machines.value.filter((machine) => machine.active).length)
  const inactiveMachinesCount = computed(() => machines.value.length - activeMachinesCount.value)

  onMounted(() => {
    void loadMachines()
  })

  async function loadMachines(): Promise<void> {
    isLoading.value = true
    try {
      const [machineList, productionSiteList] = await Promise.all([
        machinesApiClient.getMachines({ type: selectedType.value ?? undefined }),
        locationsApiClient.getProductionSites(),
      ])
      machines.value = machineList
      productionSites.value = productionSiteList
    } finally {
      isLoading.value = false
    }
  }

  function openCreateDialog(): void {
    editedMachine.value = null
    dialogVisible.value = true
  }

  function openEditDialog(machine: Machine): void {
    editedMachine.value = machine
    dialogVisible.value = true
  }

  async function saveMachine(input: MachineInput): Promise<void> {
    if (isSaving.value) return

    isSaving.value = true
    try {
      if (editedMachine.value) {
        await machinesApiClient.updateMachine(editedMachine.value.id, input)
        toast.success('Maszyna została zapisana.', input.name)
      } else {
        await machinesApiClient.createMachine(input)
        toast.success('Maszyna została dodana.', input.name)
      }

      dialogVisible.value = false
      await loadMachines()
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeactivateMachine(machine: Machine): void {
    confirm.require({
      header: 'Wyłączyć maszynę?',
      message: `Maszyna „${machine.name}” przestanie być dostępna do przypisywania w bieżącej pracy. Możesz ją później ponownie aktywować.`,
      acceptLabel: 'Wyłącz maszynę',
      accept: async () => {
        await machinesApiClient.deactivateMachine(machine.id)
        toast.success('Maszyna została wyłączona.', machine.name)
        await loadMachines()
      },
    })
  }

  return {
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
  }
}
