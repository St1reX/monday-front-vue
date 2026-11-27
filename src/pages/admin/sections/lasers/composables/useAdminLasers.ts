import { computed, onMounted, ref } from 'vue'

import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { LaserInput } from '@/types/lasers/requests/lasers.request.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'

export function useAdminLasers() {
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const lasers = ref<Laser[]>([])
  const productionSites = ref<LocationResponse[]>([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const dialogVisible = ref(false)
  const editedLaser = ref<Laser | null>(null)

  const activeLasersCount = computed(() => lasers.value.filter((laser) => laser.active).length)
  const inactiveLasersCount = computed(() => lasers.value.length - activeLasersCount.value)

  onMounted(() => {
    void loadLasers()
  })

  async function loadLasers(): Promise<void> {
    isLoading.value = true
    try {
      const [laserList, productionSiteList] = await Promise.all([
        lasersApiClient.getLasers(),
        locationsApiClient.getProductionSites(),
      ])
      lasers.value = laserList
      productionSites.value = productionSiteList
    } finally {
      isLoading.value = false
    }
  }

  function openCreateDialog(): void {
    editedLaser.value = null
    dialogVisible.value = true
  }

  function openEditDialog(laser: Laser): void {
    editedLaser.value = laser
    dialogVisible.value = true
  }

  async function saveLaser(input: LaserInput): Promise<void> {
    if (isSaving.value) return

    isSaving.value = true
    try {
      if (editedLaser.value) {
        await lasersApiClient.updateLaser(editedLaser.value.id, input)
        toast.success('Laser został zapisany.', input.name)
      } else {
        await lasersApiClient.createLaser(input)
        toast.success('Laser został dodany.', input.name)
      }

      dialogVisible.value = false
      await loadLasers()
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeactivateLaser(laser: Laser): void {
    confirm.require({
      header: 'Wyłączyć laser?',
      message: `Laser „${laser.name}” przestanie być dostępny do przypisywania w bieżącej pracy. Możesz go później ponownie aktywować.`,
      acceptLabel: 'Wyłącz laser',
      accept: async () => {
        await lasersApiClient.deactivateLaser(laser.id)
        toast.success('Laser został wyłączony.', laser.name)
        await loadLasers()
      },
    })
  }

  return {
    activeLasersCount,
    confirmDeactivateLaser,
    dialogVisible,
    editedLaser,
    inactiveLasersCount,
    isLoading,
    isSaving,
    lasers,
    loadLasers,
    openCreateDialog,
    openEditDialog,
    productionSites,
    saveLaser,
  }
}
