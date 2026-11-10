import { onMounted, ref } from 'vue'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import { contractorsApiClient } from '@/api/contractors/ContractorsApiClient'
import { toDriverLocationOptions, type DriverLocationOption } from '@/utils/drivers/driverLocations'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { Contractor } from '@/types/contractors/responses/contractors.response.types'

export function useDriverFormOptions(withContractors = false) {
  const departments = ref<DepartmentResponse[]>([])
  const contractors = ref<Contractor[]>([])
  const locations = ref<DriverLocationOption[]>([])
  const isLoadingOptions = ref(false)
  const optionsError = ref('')

  async function loadOptions(): Promise<void> {
    isLoadingOptions.value = true
    optionsError.value = ''
    try {
      const [activeDepartments, inactiveDepartments, warehouses, sites, loadedContractors] =
        await Promise.all([
          departmentsApiClient.getDepartments(),
          departmentsApiClient.getDepartments(false),
          locationsApiClient.getWarehouses(),
          locationsApiClient.getProductionSites(),
          withContractors ? contractorsApiClient.getContractors() : Promise.resolve([]),
        ])
      departments.value = [...activeDepartments, ...inactiveDepartments].sort((left, right) =>
        left.name.localeCompare(right.name, 'pl'),
      )
      locations.value = toDriverLocationOptions(warehouses, sites)
      contractors.value = loadedContractors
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
  return { departments, contractors, locations, isLoadingOptions, optionsError, loadOptions }
}
