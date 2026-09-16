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

    const workbook = XLSX.utils.book_new()
    const usedSheetNames = new Set<string>()
    const assignedItemIds = new Set<number>()

    currentOrder.departmentProgress.forEach((department, index) => {
      const departmentItems = currentOrder.items!.filter(
        (item) =>
          item.product.department.id === department.department.id &&
          item.status.code !== 'COLLECTED',
      )
      departmentItems.forEach((item) => assignedItemIds.add(item.id))
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(toExportRows(departmentItems, currentOrder.isSmallOrder)),
        getSafeSheetName(department.department.name, index, usedSheetNames),
      )
    })

    const warehouseItems = currentOrder.items.filter((item) => !assignedItemIds.has(item.id))
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(toExportRows(warehouseItems, currentOrder.isSmallOrder)),
      getSafeSheetName('Magazyn', currentOrder.departmentProgress.length, usedSheetNames),
    )

    const dateStamp = new Date().toISOString().split('T')[0]
    XLSX.writeFile(
      workbook,
      `Zestawienie_produktow_${toSafeFilePart(currentOrder.orderNumber)}_${dateStamp}.xlsx`,
    )
    toast.success('Pobrano zestawienie produktów')
  }

  return { archiveOrRestore, exportProducts, refresh }
}

function toExportRows(items: NonNullable<WarehouseOrder['items']>, isSmallOrder: boolean): unknown[][] {
  const containerLabel = isSmallOrder ? 'Paczka' : 'Paleta'

  return [
    ['SKU', 'Ilość', 'Model', 'Dział', containerLabel, 'Status'],
    ...items.map((item) => [
      item.product.skuCode,
      item.quantity,
      item.product.model,
      item.product.department.name,
      isSmallOrder ? (item.package?.name ?? '') : (item.pallet?.name ?? ''),
      item.status.label,
    ]),
  ]
}

function getSafeSheetName(name: string, index: number, usedNames: Set<string>): string {
  const fallback = `Arkusz${index + 1}`
  const base = (name || fallback).replace(/[\\/?*\[\]:]/g, '').slice(0, 31) || fallback
  let sheetName = base
  let suffix = 1

  while (usedNames.has(sheetName)) {
    const postfix = `_${suffix}`
    sheetName = `${base.slice(0, Math.max(0, 31 - postfix.length))}${postfix}`
    suffix += 1
  }

  usedNames.add(sheetName)
  return sheetName
}

function toSafeFilePart(value: string): string {
  return value
    .trim()
    .replace(/[\\/?*\[\]:]+/g, '-')
    .replace(/\s+/g, '_')
    .replace(/^-+|-+$/g, '') || 'zamowienie'
}
