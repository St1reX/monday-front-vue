import { computed, type Ref } from 'vue'

import { accessLevels, type AccessLevel } from '@/constants/accessLevels'
import { ordersAccess } from '@/constants/access'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import { useAuthStore } from '@/stores/auth.store'
import type { Order, Pallet } from '@/types/orders/responses/orders.response.types'

export function useOrderPalletsAccess({
  order,
  workspacePallet,
}: {
  order: Ref<Order | null>
  workspacePallet: Ref<Pallet | null>
}) {
  const authStore = useAuthStore()
  const { canAccess } = useRequireAccess()
  function hasOrderAndDepartmentAccess(level: AccessLevel): boolean {
    if (!authStore.user || !order.value) return false

    const requirement = level === accessLevels.manage
      ? ordersAccess.manage
      : ordersAccess.edit
    const hasModuleAccess = canAccess(requirement)
    const hasDepartmentAccess = authStore.hasDepartmentAccess(order.value.department.slug)

    return hasModuleAccess && hasDepartmentAccess
  }
  const canWritePallets = computed(() =>
    hasOrderAndDepartmentAccess(accessLevels.write),
  )
  const canManagePallets = computed(() =>
    hasOrderAndDepartmentAccess(accessLevels.manage),
  )
  const isOrderLocked = computed(() =>
    Boolean(
      order.value?.isArchived || order.value?.status?.code === orderStatusCodes.sentToWarehouse,
    ),
  )
  const isWorkspaceReadonly = computed(() =>
    Boolean(
      !canWritePallets.value ||
        isOrderLocked.value ||
        workspacePallet.value?.locked ||
        workspacePallet.value?.ready,
    ),
  )
  const isWorkspaceOwner = computed(
    () => workspacePallet.value?.ownerDepartmentId === order.value?.departmentId,
  )
  const isWorkspaceParametersReadonly = computed(
    () => isWorkspaceReadonly.value || !isWorkspaceOwner.value,
  )

  return {
    canManagePallets,
    canWritePallets,
    isOrderLocked,
    isWorkspaceParametersReadonly,
    isWorkspaceReadonly,
  }
}
