import { computed, type Ref } from 'vue'

import { accessLevels, hasRequiredAccessLevel, type AccessLevel } from '@/constants/accessLevels'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type { DepartmentResponse } from '@/types/departments/types/departments.response.types'

type UseOrdersMenuAccessOptions = {
  departments: Ref<DepartmentResponse[]>
  departmentSlug: Ref<string>
}

export function useOrdersMenuAccess({
  departments,
  departmentSlug,
}: UseOrdersMenuAccessOptions) {
  const authStore = useAuthStore()

  const accessibleDepartments = computed(() =>
    departments.value.filter((department) => canAccessDepartment(department.slug, accessLevels.read)),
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
  const canEditOrders = computed(() =>
    hasScopedModuleAccess(modules.orders, currentDepartment.value?.slug, accessLevels.write),
  )
  const canDeleteOrders = computed(
    () =>
      Boolean(currentDepartment.value) &&
      hasScopedModuleAccess(modules.orders, currentDepartment.value?.slug, accessLevels.manage) &&
      canAccessDepartment(currentDepartment.value!.slug, accessLevels.manage),
  )
  const canUseChat = computed(() => authStore.hasModuleAccess(modules.chat, accessLevels.read))

  function canAccessDepartment(
    departmentSlugValue: string | null | undefined,
    level: AccessLevel,
  ): boolean {
    if (!departmentSlugValue || !authStore.user) return false
    if (authStore.user.department === allDepartments) return true

    return authStore.user.access.departments.some(
      (access) =>
        access.departmentSlug === departmentSlugValue &&
        hasRequiredAccessLevel(access.accessLevel, level),
    )
  }

  function hasScopedModuleAccess(
    moduleSlug: string,
    departmentSlugValue: string | null | undefined,
    level: AccessLevel,
  ): boolean {
    if (!authStore.user) return false
    if (authStore.user.department === allDepartments) return true

    return authStore.user.access.modules.some(
      (access) =>
        access.moduleSlug === moduleSlug &&
        hasRequiredAccessLevel(access.accessLevel, level) &&
        (!access.departmentSlug || access.departmentSlug === departmentSlugValue),
    )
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
