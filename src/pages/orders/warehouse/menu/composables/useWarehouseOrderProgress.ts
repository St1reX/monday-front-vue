import { getDepartmentColor as resolveDepartmentColor } from '@/utils/styles/departmentColor'
import type {
  WarehouseDepartmentProgress,
  WarehouseOrder,
} from '@/types/warehouse/responses/warehouse.response.types'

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
    const departments = [...order.departmentProgress].sort((left, right) =>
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
        color: department.isReadyForWarehouse ? '#0d8751' : getProgressDepartmentColor(department),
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

  function getProgressDepartmentColor(department: WarehouseDepartmentProgress): string {
    return resolveDepartmentColor(department.department.color)
  }

  return { logisticsProgress, orderProgress, progressSegments }
}
