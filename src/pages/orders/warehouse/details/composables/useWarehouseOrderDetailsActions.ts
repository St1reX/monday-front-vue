import * as XLSX from 'xlsx'

import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { warehouseItemStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'
import { getWarehouseContainerNames } from '../utils/warehouseContainerNames'

export function useWarehouseOrderDetailsActions(
  order: () => WarehouseOrder | null,
  _setOrder: (order: WarehouseOrder) => void,
  refresh: () => Promise<void>,
) {
  const toast = useAppToast()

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
          item.status.code !== warehouseItemStatusCodes.collected,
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

  return { exportProducts, refresh }
}

function toExportRows(
  items: NonNullable<WarehouseOrder['items']>,
  isSmallOrder: boolean,
): unknown[][] {
  const containerLabel = isSmallOrder ? 'Paczka' : 'Paleta'

  return [
    ['SKU', 'Ilość', 'Model', 'Dział', containerLabel, 'Status'],
    ...items.map((item) => [
      item.product.skuCode,
      item.quantity,
      item.product.model,
      item.product.department.name,
      getWarehouseContainerNames(item, isSmallOrder),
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
  return (
    value
      .trim()
      .replace(/[\\/?*\[\]:]+/g, '-')
      .replace(/\s+/g, '_')
      .replace(/^-+|-+$/g, '') || 'zamowienie'
  )
}
