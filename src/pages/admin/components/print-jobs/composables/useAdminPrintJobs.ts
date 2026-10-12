import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { printJobsApiClient } from '@/api/print-jobs/PrintJobsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { UpdatePrintJobStatusInput } from '@/types/print-jobs/requests/printJobs.request.types'
import type {
  PrintClient,
  PrintJob,
  PrintSourceKind,
} from '@/types/print-jobs/responses/printJobs.response.types'
import { useAdminPrintJobsData } from './useAdminPrintJobsData'
import { useAdminPrintJobsForms } from './useAdminPrintJobsForms'

export function useAdminPrintJobs() {
  const route = useRoute()
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const selectedClientId = ref<number | null>(null)
  const selectedSourceLocationId = ref<number | null>(null)
  const activeSource = computed<PrintSourceKind>(() =>
    route.query.source === 'warehouse' ? 'warehouse' : 'production-site',
  )
  const data = useAdminPrintJobsData(selectedClientId)
  const sourceOptions = computed(() =>
    [
      ...data.productionSites.value
        .map((item) => ({ label: item.name, value: item.id, kind: 'production-site' as const })),
      ...data.warehouses.value
        .filter((item) => item.active)
        .map((item) => ({ label: item.name, value: item.id, kind: 'warehouse' as const })),
    ].filter((item) => item.kind === activeSource.value),
  )
  const forms = useAdminPrintJobsForms({
    activeSource,
    loadData: data.loadData,
  })
  const sourceClients = computed(() => data.clients.value.filter((client) => {
    const clientLocation = activeSource.value === 'production-site'
      ? client.productionSite
      : client.warehouse

    return Boolean(clientLocation) && (
      selectedSourceLocationId.value === null || clientLocation?.id === selectedSourceLocationId.value
    )
  }))
  const selectedSourceClients = computed(() => sourceClients.value)
  const selectedClient = computed(() =>
    sourceClients.value.find((client) => client.id === selectedClientId.value) ?? null,
  )

  watch(
    [activeSource, sourceClients],
    () => {
      if (!sourceClients.value.some((client) => client.id === selectedClientId.value)) {
        selectedClientId.value = sourceClients.value[0]?.id ?? null
      }
    },
    { immediate: true },
  )

  watch(activeSource, () => {
    selectedSourceLocationId.value = null
  })

  watch(sourceOptions, () => {
    if (!sourceOptions.value.some((source) => source.value === selectedSourceLocationId.value)) {
      selectedSourceLocationId.value = null
    }
  })

  async function setJobStatus(
    job: PrintJob,
    status: UpdatePrintJobStatusInput['status'],
  ): Promise<void> {
    await printJobsApiClient.updateJobStatus(job.id, { status })
    toast.success('Zmieniono status zadania')
    await data.loadJobs()
  }

  function confirmDeleteClient(client: PrintClient): void {
    confirm.require({
      header: 'Usunąć klienta druku?',
      message: `Klient „${client.name}” przestanie być dostępny dla nowych zadań.`,
      acceptLabel: 'Usuń klienta',
      accept: async () => {
        await printJobsApiClient.deleteClient(client.id)
        toast.success('Usunięto klienta druku')
        await data.loadData()
      },
    })
  }

  return {
    ...data,
    ...forms,
    activeSource,
    clientSourceOptions: sourceOptions,
    completedTodayCount: computed(() => data.summary.value.completedToday),
    confirmDeleteClient,
    getClientSource: (client: PrintClient) =>
      client.productionSite?.name || client.warehouse?.name || 'Brak źródła',
    inProgressCount: computed(() => data.summary.value.claimed),
    pendingCount: computed(() => data.summary.value.pending),
    selectedClientId,
    selectedClient,
    selectedSourceClients,
    selectedSourceLocationId,
    setJobStatus,
    sourceClients,
  }
}
