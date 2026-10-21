import { ref, type ComputedRef } from 'vue'

import { printJobsApiClient } from '@/api/print-jobs/PrintJobsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { CreatePrintClientInput } from '@/types/print-jobs/requests/printJobs.request.types'
import type { PrintSourceKind } from '@/types/print-jobs/responses/printJobs.response.types'
import { createPrintJobForm, type PrintJobForm } from './printJobsForm.types'

export function useAdminPrintJobsForms(input: {
  activeSource: ComputedRef<PrintSourceKind>
  loadData: () => Promise<void>
}) {
  const toast = useAppToast()
  const isSaving = ref(false)
  const clientDialogVisible = ref(false)
  const jobDialogVisible = ref(false)
  const clientForm = ref<{ sourceKind: PrintSourceKind; sourceId: number | null; name: string }>({
    sourceKind: 'production-site',
    sourceId: null,
    name: '',
  })
  const jobForm = ref<PrintJobForm>(createPrintJobForm())

  function openClientDialog(): void {
    clientForm.value = { sourceKind: input.activeSource.value, sourceId: null, name: '' }
    clientDialogVisible.value = true
  }

  function openJobDialog(): void {
    jobForm.value = createPrintJobForm()
    jobDialogVisible.value = true
  }

  async function saveClient(): Promise<void> {
    const sourceId = clientForm.value.sourceId
    if (!sourceId) {
      toast.warning('Wybierz źródło', 'Klient musi być przypisany do zakładu produkcyjnego albo magazynu.')
      return
    }
    isSaving.value = true
    try {
      const form = clientForm.value
      const request: CreatePrintClientInput = { name: form.name.trim() || undefined }
      if (form.sourceKind === 'production-site') {
        request.productionSiteId = sourceId
      } else {
        request.warehouseId = sourceId
      }
      await printJobsApiClient.createClient(request)
      clientDialogVisible.value = false
      toast.success('Dodano klienta druku')
      await input.loadData()
    } finally {
      isSaving.value = false
    }
  }

  async function saveJob(): Promise<void> {
    const form = jobForm.value
    if (!form.clientId || (!form.skuCode.trim() && !form.file)) {
      toast.warning('Uzupełnij zadanie', 'Wybierz klienta oraz podaj SKU lub załącz plik.')
      return
    }
    isSaving.value = true
    try {
      await printJobsApiClient.createJob({
        printClientId: form.clientId,
        quantity: form.quantity,
        isColor: form.isColor,
        printSize: form.printSize,
        skuCode: form.skuCode.trim() || undefined,
        productName: form.productName.trim() || undefined,
        file: form.file,
      })
      jobDialogVisible.value = false
      toast.success('Dodano zadanie do kolejki')
      await input.loadData()
    } finally {
      isSaving.value = false
    }
  }

  return {
    isSaving,
    clientDialogVisible,
    jobDialogVisible,
    clientForm,
    jobForm,
    openClientDialog,
    openJobDialog,
    saveClient,
    saveJob,
  }
}
