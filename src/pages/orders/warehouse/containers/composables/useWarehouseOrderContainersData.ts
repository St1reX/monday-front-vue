import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { warehouseAccess } from '@/constants/access'
import { warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehousePackage, WarehousePallet } from '@/types/warehouse/responses/warehouse.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

type Container = WarehousePallet | WarehousePackage

export function useWarehouseOrderContainersData() {
  const route = useRoute()
  const { canAccess } = useRequireAccess()
  const orderId = computed(() => Number(route.params.id))
  const order = ref<Awaited<ReturnType<typeof warehouseApiClient.getOrder>> | null>(null)
  const isInternalOrder = computed(() => order.value?.isInternalOrder ?? false)
  const isPackages = computed(() => order.value?.isSmallOrder ?? false)
  const usesVirtualPackage = computed(() => isPackages.value && order.value?.noContainers)
  const canManageContainers = computed(() =>
    canAccess(warehouseAccess.write) && !isInternalOrder.value && !usesVirtualPackage.value && [
      warehouseOrderStatusCodes.collecting,
      warehouseOrderStatusCodes.inProductionShortages,
    ].includes(order.value?.status.code as never),
  )
  const containerManagementMessage = computed(() => {
    if (!order.value || canManageContainers.value) return null
    if (usesVirtualPackage.value) return 'Zawartość paczki P01 jest uzupełniana przez system.'

    if ([warehouseOrderStatusCodes.new, warehouseOrderStatusCodes.readyForCollection]
      .includes(order.value.status.code as never)) {
      return 'Edycja palet i paczek będzie dostępna po rozpoczęciu zbierania zamówienia.'
    }

    return 'Edycja palet i paczek nie jest dostępna po przygotowaniu transportu.'
  })
  const pallets = ref<WarehousePallet[]>([])
  const palletStatuses = ref<StatusResponse[]>([])
  const packages = ref<WarehousePackage[]>([])
  const selectedId = ref<number | null>(null)
  const isLoading = ref(false)
  const containers = computed<Container[]>(() => isPackages.value ? packages.value : pallets.value)
  const selected = computed(() => containers.value.find((container) => container.id === selectedId.value) ?? null)
  const summary = computed(() => ({ ready: containers.value.filter((container) => container.ready).length, weight: containers.value.reduce((total, container) => total + container.summary.totalWeightKg, 0), departmentOrders: order.value?.counts.departmentOrdersCount ?? 0, total: containers.value.length }))
  const containerLabel = computed(() => isPackages.value ? 'paczki' : 'palety')

  watch(orderId, () => void loadPageData(), { immediate: true })

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return
    isLoading.value = true
    try {
      order.value = await warehouseApiClient.getOrder(orderId.value)
      const [, statuses] = await Promise.all([
        refreshContainers(),
        !isInternalOrder.value && !isPackages.value
          ? warehouseApiClient.getPalletStatuses(orderId.value)
          : Promise.resolve([]),
      ])
      palletStatuses.value = statuses
    } finally { isLoading.value = false }
  }

  async function refreshContainers(preferredContainerId: number | null = selectedId.value): Promise<void> {
    if (isInternalOrder.value) {
      pallets.value = []
      packages.value = []
      selectedId.value = null
      return
    }

    if (isPackages.value) { packages.value = await warehouseApiClient.getPackages(orderId.value); pallets.value = [] }
    else { pallets.value = await warehouseApiClient.getPallets(orderId.value); packages.value = [] }
    selectedId.value = containers.value.some((container) => container.id === preferredContainerId) ? preferredContainerId : (containers.value[0]?.id ?? null)
  }

  function statusStyle(container: Container): Record<string, string> {
    return container.status.color ? { background: `${container.status.color}1f`, color: container.status.color } : {}
  }

  return { canManageContainers, containerManagementMessage, containerLabel, containers, isInternalOrder, isLoading, isPackages, order, orderId, packages, pallets, palletStatuses, refreshContainers, selected, selectedId, statusStyle, summary, loadPageData }
}
