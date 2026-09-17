import { onMounted, ref, watch, type ComputedRef, type Ref } from 'vue'

import { printJobsApiClient } from '@/api/print-jobs/PrintJobsApiClient'
import type {
  PrintClient,
  PrintDepartment,
  PrintJob,
  PrintSourceKind,
  PrintWarehouse,
} from '@/types/print-jobs/responses/printJobs.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export function useAdminPrintJobsData(
  activeSource: ComputedRef<PrintSourceKind>,
  selectedClientId: Ref<number | null>,
) {
  const departments = ref<PrintDepartment[]>([])
  const warehouses = ref<PrintWarehouse[]>([])
  const clients = ref<PrintClient[]>([])
  const jobs = ref<PrintJob[]>([])
  const statuses = ref<StatusResponse[]>([])
  const isLoading = ref(false)
  const page = ref(1)
  const pageSize = ref(25)
  const totalRecords = ref(0)
  const summary = ref({ pending: 0, claimed: 0, completedToday: 0 })

  watch(activeSource, () => {
    selectedClientId.value = null
    page.value = 1
    void loadJobs()
  })
  watch(selectedClientId, () => {
    page.value = 1
    void loadJobs()
  })

  async function loadData(): Promise<void> {
    isLoading.value = true
    try {
      const [departmentList, warehouseList, clientList, statusList] = await Promise.all([
        printJobsApiClient.getDepartments(),
        printJobsApiClient.getWarehouses(),
        printJobsApiClient.getClients(),
        printJobsApiClient.getStatuses(),
      ])
      departments.value = departmentList
      warehouses.value = warehouseList
      clients.value = clientList
      statuses.value = statusList
      await loadJobs()
    } finally {
      isLoading.value = false
    }
  }

  async function changePage(event: { page: number; rows: number }): Promise<void> {
    page.value = event.page + 1
    pageSize.value = event.rows
    await loadJobs()
  }

  async function loadJobs(): Promise<void> {
    isLoading.value = true
    try {
      const jobsPage = await printJobsApiClient.getJobs({
        source: activeSource.value,
        clientId: selectedClientId.value || undefined,
        page: page.value,
        pageSize: pageSize.value,
      })
      jobs.value = jobsPage.items
      totalRecords.value = jobsPage.total
      summary.value = jobsPage.summary
    } finally {
      isLoading.value = false
    }
  }

  onMounted(() => {
    void loadData()
  })

  return {
    departments,
    warehouses,
    clients,
    jobs,
    statuses,
    isLoading,
    page,
    pageSize,
    totalRecords,
    summary,
    changePage,
    loadData,
    loadJobs,
  }
}
