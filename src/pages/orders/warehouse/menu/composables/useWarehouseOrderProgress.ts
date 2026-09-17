import { departmentBadgeColors, type DepartmentSlug } from '@/constants/departments'
import type {
  WarehouseDepartmentProgress,
  WarehouseOrder,
} from '@/types/warehouse/responses/warehouse.response.types'

const departmentOrder: Record<string, number> = {
  ss: 0,
  blotniki: 1,
  progi: 2,
  opaski: 3,
  'magazyn-laskowa': 4,
}

export function useWarehouseOrderProgress() {
  function percent(ready: number, total: number): number {
    return total ? Math.round((ready / total) * 100) : 0
  }

  function orderProgress(order: WarehouseOrder) {
    return {
      ready: order.counts.readyQuantity,
      total: order.counts.totalQuantity,
      percent: percent(order.counts.readyQuantity, order.counts.totalQuantity),
    }
  }

  function warehouseSegmentProgress(order: WarehouseOrder) {
    if (!order.departmentProgress.length) return orderProgress(order)

    const collectedQuantity = order.counts.collectedQuantity
    return {
      ready: collectedQuantity,
      total: collectedQuantity,
      percent: collectedQuantity ? 100 : 0,
    }
  }

  function logisticsProgress(order: WarehouseOrder) {
    const progress = order.isSmallOrder ? order.packageProgress : order.palletProgress

    return {
      ready: progress.ready,
      total: progress.total,
      percent: percent(progress.ready, progress.total),
    }
  }

  function progressSegments(order: WarehouseOrder) {
    const departments = [...order.departmentProgress].sort(
      (left, right) =>
        (departmentOrder[left.department.slug] ?? Number.MAX_SAFE_INTEGER) -
          (departmentOrder[right.department.slug] ?? Number.MAX_SAFE_INTEGER) ||
        left.department.name.localeCompare(right.department.name, 'pl'),
    )
    const warehouse = warehouseSegmentProgress(order)

    return [
      ...departments.map((department) => ({
        id: `department-${department.orderId}`,
        departmentOrderId: department.orderId,
        departmentSlug: department.department.slug,
        label: department.department.name,
        ready: department.completedQuantity,
        total: department.totalQuantity,
        percent: percent(department.completedQuantity, department.totalQuantity),
        color: department.isReadyForWarehouse ? '#0d8751' : getDepartmentColor(department),
        isComplete: department.isReadyForWarehouse,
        needsReadyApproval:
          department.totalQuantity > 0 &&
          department.completedQuantity >= department.totalQuantity &&
          !department.isReadyForWarehouse,
      })),
      {
        id: 'warehouse',
        departmentOrderId: null,
        departmentSlug: null,
        label: 'Magazyn',
        ready: warehouse.ready,
        total: warehouse.total,
        percent: warehouse.percent,
        color: warehouse.ready >= warehouse.total ? '#0d8751' : '#0f6f8c',
        isComplete: warehouse.ready >= warehouse.total,
        needsReadyApproval: false,
      },
    ].filter((item) => item.total || item.ready)
  }

  function getDepartmentColor(department: WarehouseDepartmentProgress): string {
    return departmentBadgeColors[department.department.slug as DepartmentSlug]?.color ?? '#64748b'
  }

  return { logisticsProgress, orderProgress, progressSegments }
}
