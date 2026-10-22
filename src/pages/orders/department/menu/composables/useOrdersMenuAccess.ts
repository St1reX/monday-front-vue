import { computed, type Ref } from 'vue'

import { ordersAccess } from '@/constants/access'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAuthStore } from '@/stores/auth.store'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

type UseOrdersMenuAccessOptions = {
  departments: Ref<DepartmentResponse[]>
  departmentSlug: Ref<string>
}

export function useOrdersMenuAccess({ departments, departmentSlug }: UseOrdersMenuAccessOptions) {
  const authStore = useAuthStore()
  const { canAccess } = useRequireAccess()

  const accessibleDepartments = computed(() =>
    departments.value.filter((department) =>
      canAccessDepartment(department.slug),
    ),
  )
  const currentDepartment = computed(
    () =>
      accessibleDepartments.value.find((department) => department.slug === departmentSlug.value) ??
      null,
  )
  const requestedDepartmentExists = computed(() =>
    departments.value.some((department) => department.slug === departmentSlug.value),
  )
  const canUseDepartment = computed(() => Boolean(currentDepartment.value))
  const canEditOrders = computed(() => canAccess(ordersAccess.edit))
  const canDeleteOrders = computed(
    () =>
      Boolean(currentDepartment.value) &&
      canAccess(ordersAccess.manage) &&
      canAccessDepartment(currentDepartment.value!.slug),
  )
  const canUseChat = computed(() => canAccess(ordersAccess.chat))

  function canAccessDepartment(
    departmentSlugValue: string | null | undefined,
  ): boolean {
    if (!departmentSlugValue || !authStore.user) return false
    return authStore.hasDepartmentAccess(departmentSlugValue)
  }

  return {
    accessibleDepartments,
    canAccessDepartment,
    canDeleteOrders,
    canEditOrders,
    canUseChat,
    canUseDepartment,
    currentDepartment,
    requestedDepartmentExists,
  }
}
