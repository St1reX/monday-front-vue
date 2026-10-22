import { computed, type Ref } from 'vue'

import { accessLevels, type AccessLevel } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

type UseOrdersMenuAccessOptions = {
  departments: Ref<DepartmentResponse[]>
  departmentSlug: Ref<string>
}

export function useOrdersMenuAccess({ departments, departmentSlug }: UseOrdersMenuAccessOptions) {
  const authStore = useAuthStore()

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
  const canEditOrders = computed(() => hasModuleAccess(modules.orders, accessLevels.write))
  const canDeleteOrders = computed(
    () =>
      Boolean(currentDepartment.value) &&
      hasModuleAccess(modules.orders, accessLevels.manage) &&
      canAccessDepartment(currentDepartment.value!.slug),
  )
  const canUseChat = computed(() => authStore.hasModuleAccess(modules.orderChat, accessLevels.read))

  function canAccessDepartment(
    departmentSlugValue: string | null | undefined,
  ): boolean {
    if (!departmentSlugValue || !authStore.user) return false
    return authStore.hasDepartmentAccess(departmentSlugValue)
  }

  function hasModuleAccess(
    moduleSlug: (typeof modules)[keyof typeof modules],
    level: AccessLevel,
  ): boolean {
    return authStore.hasModuleAccess(moduleSlug, level)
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
