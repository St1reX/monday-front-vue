import { computed, onMounted, ref, watch } from 'vue'
import ContextMenu from 'primevue/contextmenu'

import { contractorsApiClient } from '@/api/contractors/ContractorsApiClient'
import type { ContractorSavePayload } from '@/types/contractors/requests/contractors.request.types'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  Contractor,
  ContractorCourierOption,
} from '@/types/contractors/responses/contractors.response.types'

export function useAdminContractors() {
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const contractors = ref<Contractor[]>([])
  const courierOptions = ref<ContractorCourierOption[]>([])
  const selectedContractor = ref<Contractor | null>(null)
  const contextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
  const contextMenuContractor = ref<Contractor | null>(null)
  const editedContractor = ref<Contractor | null>(null)
  const search = ref('')
  const dialogVisible = ref(false)
  const isLoading = ref(false)
  const isSaving = ref(false)

  const activeContractors = computed(() => contractors.value.filter((contractor) => contractor.active).length)
  const contractorsWithEmail = computed(() => contractors.value.filter((contractor) => contractor.email).length)
  const contractorsWithPhone = computed(() => contractors.value.filter((contractor) => contractor.phone).length)
  const contractorsWithLogo = computed(() => contractors.value.filter((contractor) => contractor.photo).length)
  const contextMenuItems = computed(() => [
    {
      label: 'Edytuj kontrahenta',
      command: () => {
        if (contextMenuContractor.value) {
          openEditDialog(contextMenuContractor.value)
        }
      },
    },
    {
      label: 'Usuń kontrahenta',
      command: () => {
        if (contextMenuContractor.value) {
          confirmDeleteContractor(contextMenuContractor.value)
        }
      },
    },
  ])

  const filteredContractors = computed(() => {
    const query = search.value.trim().toLowerCase()

    if (!query) {
      return contractors.value
    }

    return contractors.value.filter((contractor) =>
      [
        contractor.name,
        contractor.email,
        contractor.phone,
        contractor.street,
        contractor.buildingNumber,
        contractor.city,
        contractor.postalCode,
        contractor.country,
        contractor.preferredCourierLabel,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  })

  watch(filteredContractors, (entries) => {
    if (!selectedContractor.value || entries.some((contractor) => contractor.id === selectedContractor.value?.id)) {
      return
    }

    selectedContractor.value = entries[0] ?? null
  })

  onMounted(() => {
    void loadContractors()
  })

  async function loadContractors(): Promise<void> {
    isLoading.value = true

    try {
      const [contractorList, courierList] = await Promise.all([
        contractorsApiClient.getContractors({ active: true }),
        contractorsApiClient.getCourierOptions(),
      ])

      contractors.value = contractorList
      courierOptions.value = courierList
      syncSelectedContractor()
    } finally {
      isLoading.value = false
    }
  }

  function openCreateDialog(): void {
    editedContractor.value = null
    dialogVisible.value = true
  }

  function openEditDialog(contractor: Contractor): void {
    editedContractor.value = contractor
    selectedContractor.value = contractor
    dialogVisible.value = true
  }

  function openContextMenu(event: MouseEvent, contractor: Contractor): void {
    event.preventDefault()
    selectedContractor.value = contractor
    contextMenuContractor.value = contractor
    contextMenu.value?.show(event)
  }

  async function saveContractor(payload: ContractorSavePayload): Promise<void> {
    if (isSaving.value) return

    isSaving.value = true

    try {
      const savedContractor = editedContractor.value
        ? await contractorsApiClient.patchContractor(editedContractor.value.id, payload)
        : await contractorsApiClient.addContractor(payload)

      dialogVisible.value = false
      selectedContractor.value = savedContractor
      await loadContractors()
      toast.success('Zapisano kontrahenta')
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeleteContractor(contractor: Contractor): void {
    confirm.require({
      header: 'Usuń kontrahenta',
      message: `Czy na pewno chcesz usunąć kontrahenta "${contractor.name}"? Można to zrobić tylko, gdy wszystkie jego zamówienia są w archiwum.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await contractorsApiClient.deleteContractor(contractor.id)
        await loadContractors()
        toast.success('Usunięto kontrahenta')
      },
    })
  }

  function syncSelectedContractor(): void {
    if (!selectedContractor.value) {
      selectedContractor.value = contractors.value[0] ?? null
      return
    }

    selectedContractor.value =
      contractors.value.find((contractor) => contractor.id === selectedContractor.value?.id) ??
      contractors.value[0] ??
      null
  }

  return {
    activeContractors,
    confirmDeleteContractor,
    contextMenu,
    contextMenuContractor,
    contextMenuItems,
    contractors,
    courierOptions,
    contractorsWithEmail,
    contractorsWithLogo,
    contractorsWithPhone,
    dialogVisible,
    editedContractor,
    filteredContractors,
    isLoading,
    isSaving,
    loadContractors,
    openContextMenu,
    openCreateDialog,
    openEditDialog,
    saveContractor,
    search,
    selectedContractor,
  }
}
