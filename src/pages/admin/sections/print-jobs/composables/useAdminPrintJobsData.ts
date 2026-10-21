import { onMounted, ref, watch, type Ref } from 'vue'

import { printJobsApiClient } from '@/api/print-jobs/PrintJobsApiClient'
import type {
  PrintClient,
  PrintProductionSite,
  PrintJob,
  PrintWarehouse,
} from '@/types/print-jobs/responses/printJobs.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export function useAdminPrintJobsData(
  selectedClientId: Ref<number | null>,
) {
  const productionSites = ref<PrintProductionSite[]>([])
  const warehouses = ref<PrintWarehouse[]>([])
  const clients = ref<PrintClient[]>([])
  const jobs = ref<PrintJob[]>([])
  const statuses = ref<StatusResponse[]>([])
  const isLoading = ref(false)
  const page = ref(1)
  const pageSize = ref(25)
  const totalRecords = ref(0)
  const summary = ref({ pending: 0, claimed: 0, completedToday: 0 })

  watch(selectedClientId, () => {
    page.value = 1
    void loadJobs()
  })

  async function loadData(): Promise<void> {
    isLoading.value = true
    try {
      const [productionSiteList, warehouseList, clientList, statusList] = await Promise.all([
        printJobsApiClient.getProductionSites(),
        printJobsApiClient.getWarehouses(),
        printJobsApiClient.getClients(),
        printJobsApiClient.getStatuses(),
      ])
      productionSites.value = productionSiteList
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
    if (!selectedClientId.value) {
      jobs.value = []
      totalRecords.value = 0
      summary.value = { pending: 0, claimed: 0, completedToday: 0 }
      return
    }

    isLoading.value = true
    try {
      const jobsPage = await printJobsApiClient.getJobs({
        clientId: selectedClientId.value,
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
    productionSites,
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
