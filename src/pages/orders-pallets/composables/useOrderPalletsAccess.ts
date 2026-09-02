import { computed, type Ref } from 'vue'

import { accessLevels, hasRequiredAccessLevel } from '@/constants/accessLevels'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import { useAuthStore } from '@/stores/auth.store'
import type { Order, Pallet } from '@/types/orders/types/orders.response.types'

export function useOrderPalletsAccess({
  order,
  workspacePallet,
}: {
  order: Ref<Order | null>
  workspacePallet: Ref<Pallet | null>
}) {
  const authStore = useAuthStore()
  const canManagePallets = computed(() => {
    if (!authStore.user || !order.value) return false
    if (authStore.user.department === allDepartments) return true
    const hasOrderManageAccess = authStore.user.access.modules.some(
      (access) =>
        access.moduleSlug === modules.orders &&
        hasRequiredAccessLevel(access.accessLevel, accessLevels.manage) &&
        (!access.departmentSlug || access.departmentSlug === order.value?.department.slug),
    )
    const hasDepartmentManageAccess = authStore.user.access.departments.some(
      (access) =>
        access.departmentSlug === order.value?.department.slug &&
        hasRequiredAccessLevel(access.accessLevel, accessLevels.manage),
    )
    return hasOrderManageAccess && hasDepartmentManageAccess
  })
  const isOrderLocked = computed(() =>
    Boolean(
      order.value?.isArchived || order.value?.status?.code === orderStatusCodes.sentToWarehouse,
    ),
  )
  const isWorkspaceReadonly = computed(() =>
    Boolean(isOrderLocked.value || workspacePallet.value?.locked || workspacePallet.value?.ready),
  )
  return { canManagePallets, isOrderLocked, isWorkspaceReadonly }
}
