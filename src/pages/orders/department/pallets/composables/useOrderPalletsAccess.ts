import { computed, type Ref } from 'vue'

import { accessLevels, hasRequiredAccessLevel, type AccessLevel } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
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
  function hasOrderAndDepartmentAccess(level: AccessLevel): boolean {
    if (!authStore.user || !order.value) return false

    const hasModuleAccess = authStore.user.access.modules.some(
      (access) =>
        access.moduleSlug === modules.orders &&
        hasRequiredAccessLevel(access.accessLevel, level),
    )
    const hasDepartmentAccess = authStore.user.access.departments.some(
      (access) =>
        access.departmentSlug === order.value?.department.slug &&
        hasRequiredAccessLevel(access.accessLevel, level),
    )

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
