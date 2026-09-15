import * as XLSX from 'xlsx'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import type { WarehouseOrder } from '@/types/warehouse/types/warehouse.response.types'

export function useWarehouseOrderDetailsActions(
  order: () => WarehouseOrder | null,
  setOrder: (order: WarehouseOrder) => void,
  refresh: () => Promise<void>,
) {
  const confirm = useAppConfirm()
  const toast = useAppToast()

  function archiveOrRestore(): void {
    const currentOrder = order()
    if (!currentOrder) return

    const restore = Boolean(currentOrder.archivedAt)
    confirm.require({
      header: restore ? 'Przywrócić zamówienie?' : 'Archiwizować zamówienie?',
      message: restore
        ? 'Zamówienie wróci na aktywną listę magazynu.'
        : 'Zamówienie zostanie oznaczone jako wysłane i przeniesione do archiwum.',
      acceptLabel: restore ? 'Przywróć' : 'Archiwizuj',
      accept: async () => {
        const savedOrder = restore
          ? await warehouseApiClient.restoreOrder(currentOrder.id)
          : await warehouseApiClient.archiveOrder(currentOrder.id)
        setOrder(savedOrder)
        toast.success(restore ? 'Zamówienie przywrócone' : 'Zamówienie zarchiwizowane')
      },
    })
  }

  function exportProducts(): void {
    const currentOrder = order()
    if (!currentOrder?.items?.length) {
      toast.warning('Brak pozycji do eksportu')
      return
    }

    const rows = currentOrder.items.map((item) => ({
      SKU: item.product.skuCode,
      Model: item.product.model,
      Dział: item.product.department.name,
      Ilość: item.quantity,
      Status: item.status.label,
      [currentOrder.isSmallOrder ? 'Paczka' : 'Paleta']: currentOrder.isSmallOrder
        ? (item.package?.name ?? '')
        : (item.pallet?.name ?? ''),
    }))
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Magazyn')
    XLSX.writeFile(workbook, `Zestawienie_produktow_${currentOrder.orderNumber}.xlsx`)
    toast.success('Pobrano zestawienie produktów')
  }

  return { archiveOrRestore, exportProducts, refresh }
}
