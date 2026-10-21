import { computed, type Ref } from 'vue'

import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

type UseAdminProductsFiltersOptions = {
  departments: Ref<DepartmentResponse[]>
  search: Ref<string>
  departmentId: Ref<number | null>
}

export function useAdminProductsFilters({
  departments,
  search,
  departmentId,
}: UseAdminProductsFiltersOptions) {
  const departmentOptions = computed(() => [
    { label: 'Wszystkie działy', value: null },
    ...departments.value.map((department) => ({
      label: department.shortcut ? `${department.name} (${department.shortcut})` : department.name,
      value: department.id,
    })),
  ])

  return {
    departmentId,
    departmentOptions,
    search,
  }
}
