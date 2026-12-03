import { onMounted, ref } from 'vue'

import { machineTypes } from '@/constants/machines/machines.const'
import { machinesApiClient } from '@/api/machines/MachinesApiClient'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import { contractorsApiClient } from '@/api/contractors/ContractorsApiClient'
import type { DriverLocationOption } from '@/types/drivers/drivers.types'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Contractor } from '@/types/contractors/responses/contractors.response.types'

export function useDriverFormOptions(withTriggerReferences = false) {
  const departments = ref<DepartmentResponse[]>([])
  const lasers = ref<Machine[]>([])
  const contractors = ref<Contractor[]>([])
  const locations = ref<DriverLocationOption[]>([])
  const isLoadingOptions = ref(false)
  const optionsError = ref('')

  async function loadOptions(): Promise<void> {
    isLoadingOptions.value = true
    optionsError.value = ''
    try {
      const [
        activeDepartments,
        inactiveDepartments,
        warehouses,
        sites,
        loadedContractors,
        loadedLasers,
      ] = await Promise.all([
        departmentsApiClient.getDepartments(),
        departmentsApiClient.getDepartments(false),
        locationsApiClient.getWarehouses(),
        locationsApiClient.getProductionSites(),
        withTriggerReferences ? contractorsApiClient.getContractors() : Promise.resolve([]),
        withTriggerReferences ? machinesApiClient.getMachines({ type: machineTypes.LASER, active: true }) : Promise.resolve([]),
      ])
      departments.value = [...activeDepartments, ...inactiveDepartments].sort((left, right) =>
        left.name.localeCompare(right.name, 'pl'),
      )
      locations.value = [
        ...warehouses.map((location) => ({
          id: location.id,
          kind: 'warehouse' as const,
          label: `Magazyn · ${location.name}`,
        })),
        ...sites.map((location) => ({
          id: location.id,
          kind: 'production-site' as const,
          label: `Produkcja · ${location.name}`,
        })),
      ].sort((left, right) => left.label.localeCompare(right.label, 'pl'))
      contractors.value = loadedContractors
      lasers.value = loadedLasers.filter((laser) => laser.productionSiteId !== null)
    } catch (error) {
      optionsError.value =
        error instanceof Error ? error.message : 'Nie udało się pobrać działów i lokalizacji.'
    } finally {
      isLoadingOptions.value = false
    }
  }
  onMounted(() => {
    void loadOptions()
  })
  return {
    departments,
    lasers,
    contractors,
    locations,
    isLoadingOptions,
    optionsError,
    loadOptions,
  }
}
