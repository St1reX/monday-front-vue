import { Archive, CircleCheck, Play, Send, Truck } from '@lucide/vue'
import { computed, ref, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { FinishWarehouseCollectionResponse, WarehouseOrder, WarehouseOrderItem, WarehousePackage, WarehousePallet } from '@/types/warehouse/responses/warehouse.response.types'

type CollectItem = (item: WarehouseOrderItem, quantity?: number, palletId?: number, packageId?: number) => Promise<void>

export function useWarehouseOrderDetailsWorkflow(
  order: Ref<WarehouseOrder | null>,
  setOrder: (order: WarehouseOrder) => void,
  collectItemRequest: CollectItem,
  refreshOrder: () => Promise<void>,
) {
  const router = useRouter()
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const startCollectionVisible = ref(false)
  const transportDialogVisible = ref(false)
  const smallPackageSelectionVisible = ref(false)
  const selectedSmallCollectionItem = ref<WarehouseOrderItem | null>(null)
  const smallCollectionQuantity = ref<number | undefined>()
  const smallPackages = ref<WarehousePackage[]>([])
  const palletSelectionVisible = ref(false)
  const selectedPalletCollectionItem = ref<WarehouseOrderItem | null>(null)
  const palletCollectionQuantity = ref<number | undefined>()
  const warehousePallets = ref<WarehousePallet[]>([])

  const orderAction = computed(() => {
    switch (order.value?.status.code) {
      case warehouseOrderStatusCodes.new: return { label: 'Przekaż do zbierania', icon: Send, run: () => warehouseApiClient.sendToCollection(order.value!.id) }
      case warehouseOrderStatusCodes.readyForCollection: return { label: 'Rozpocznij zbieranie', icon: Play, run: () => warehouseApiClient.startCollection(order.value!.id, { createSession: false }) }
      case warehouseOrderStatusCodes.collecting: return { label: 'Zakończ zbieranie', icon: CircleCheck, run: () => warehouseApiClient.finishCollection(order.value!.id, true) }
      case warehouseOrderStatusCodes.inProductionShortages:
        return order.value?.isInternalOrder
          ? { label: 'Archiwizuj zamówienie', icon: Archive, run: () => warehouseApiClient.ship(order.value!.id) }
          : { label: 'Przygotuj transport', icon: Truck, run: async () => order.value! }
      case warehouseOrderStatusCodes.waitingForTransport: return { label: 'Wyślij zamówienie', icon: Send, run: () => warehouseApiClient.ship(order.value!.id) }
      default: return null
    }
  })

  async function collectItem(item: WarehouseOrderItem, quantity?: number): Promise<void> {
    if (!order.value) return
    if (order.value.isSmallOrder && !order.value.noContainers) {
      const packages = await warehouseApiClient.getPackages(order.value.id)
      if (!packages.length) {
        toast.warning('Utwórz paczkę przed zbieraniem pozycji. Przechodzę do zakładki paczek.')
        await router.push({ name: 'warehouse-order-containers', params: { id: order.value.id } })
        return
      }
      smallPackages.value = packages
      selectedSmallCollectionItem.value = item
      smallCollectionQuantity.value = quantity
      smallPackageSelectionVisible.value = true
      return
    }
    if (!order.value.isSmallOrder && !order.value.noContainers) {
      const pallets = await warehouseApiClient.getPallets(order.value.id)
      if (!pallets.length) {
        toast.warning('Utwórz paletę przed zbieraniem pozycji. Przechodzę do zakładki palet.')
        await router.push({ name: 'warehouse-order-containers', params: { id: order.value.id } })
        return
      }
      warehousePallets.value = pallets
      selectedPalletCollectionItem.value = item
      palletCollectionQuantity.value = quantity
      palletSelectionVisible.value = true
      return
    }
    await collectItemRequest(item, quantity)
    await refreshOrder()
  }

  async function confirmPalletCollection(palletId: number): Promise<void> {
    if (!selectedPalletCollectionItem.value) return
    await collectItemRequest(selectedPalletCollectionItem.value, palletCollectionQuantity.value, palletId)
    await refreshOrder()
    palletSelectionVisible.value = false
    selectedPalletCollectionItem.value = null
    palletCollectionQuantity.value = undefined
  }

  async function confirmSmallPackageCollection(packageId: number): Promise<void> {
    if (!selectedSmallCollectionItem.value) return
    await collectItemRequest(selectedSmallCollectionItem.value, smallCollectionQuantity.value, undefined, packageId)
    await refreshOrder()
    smallPackageSelectionVisible.value = false
    selectedSmallCollectionItem.value = null
    smallCollectionQuantity.value = undefined
  }

  async function runOrderAction(): Promise<void> {
    if (!orderAction.value || !order.value) return
    if (order.value.status.code === warehouseOrderStatusCodes.readyForCollection) {
      if (order.value.noContainers !== null) {
        setOrder(await orderAction.value.run())
        toast.success('Zbieranie zostało rozpoczęte')
      } else {
        startCollectionVisible.value = true
      }
      return
    }
    if (order.value.status.code === warehouseOrderStatusCodes.inProductionShortages) {
      if (!order.value.isInternalOrder) {
        transportDialogVisible.value = true
        return
      }
      confirm.require({
        header: 'Zarchiwizować zamówienie?',
        message: 'Zamówienie wewnętrzne zostanie zarchiwizowane wraz z aktywnymi elementami powiązanymi.',
        acceptLabel: 'Archiwizuj',
        rejectLabel: 'Anuluj',
        accept: async () => {
          setOrder(await orderAction.value!.run())
          toast.success('Zamówienie zostało zarchiwizowane')
        },
      })
      return
    }
    if (order.value.status.code === warehouseOrderStatusCodes.waitingForTransport) {
      confirm.require({ header: 'Wysłać zamówienie?', message: 'Zamówienie zostanie zarchiwizowane wraz z aktywnymi elementami powiązanymi.', acceptLabel: 'Wyślij', accept: async () => { setOrder(await orderAction.value!.run()); toast.success('Zamówienie zostało wysłane') } })
      return
    }
    const messages: Record<string, { header: string; message: string; toast: string }> = {
      [warehouseOrderStatusCodes.new]: { header: 'Przekazać do zbierania?', message: 'Zamówienie będzie dostępne do rozpoczęcia zbierania.', toast: 'Zamówienie przekazane do zbierania' },
      [warehouseOrderStatusCodes.collecting]: { header: 'Zakończyć zbieranie?', message: 'Otwarte sesje zostaną zakończone, a niezebrane pozycje zostaną przekazane do produkcji.', toast: 'Zbieranie zostało zakończone' },
    }
    const confirmation = messages[order.value.status.code]
    if (!confirmation) return
    confirm.require({ header: confirmation.header, message: confirmation.message, acceptLabel: 'Potwierdź', rejectLabel: 'Anuluj', accept: async () => {
      const wasCollecting = order.value?.status.code === warehouseOrderStatusCodes.collecting
      const wasEverythingCollected = order.value?.counts.notCollectedQuantity === 0
      const updatedOrder: FinishWarehouseCollectionResponse = await orderAction.value!.run()
      setOrder(updatedOrder)
      if (updatedOrder.pwpError) {
        toast.warning(confirmation.toast, updatedOrder.pwpError)
      } else {
        toast.success(confirmation.toast)
      }
      if (
        wasCollecting &&
        wasEverythingCollected &&
        !updatedOrder.isInternalOrder &&
        updatedOrder.status.code === warehouseOrderStatusCodes.inProductionShortages &&
        updatedOrder.counts.departmentOrdersCount === 0
      ) transportDialogVisible.value = true
    } })
  }

  function deleteOrder(): void {
    if (!order.value) return
    confirm.require({ header: 'Trwale usunąć zamówienie?', message: 'Usunięte zostaną także utworzone zamówienia działowe i braki. Tej operacji nie można cofnąć.', acceptLabel: 'Usuń trwale', rejectLabel: 'Anuluj', accept: async () => {
      await warehouseApiClient.deleteOrder(order.value!.id)
      toast.success('Zamówienie zostało usunięte')
      await router.push({ name: 'warehouse-orders' })
    } })
  }

  return { collectItem, confirmPalletCollection, confirmSmallPackageCollection, deleteOrder, orderAction, runOrderAction, palletSelectionVisible, smallPackages, smallPackageSelectionVisible, startCollectionVisible, transportDialogVisible, warehousePallets }
}
