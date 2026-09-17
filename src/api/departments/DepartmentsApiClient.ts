import { ApiClient } from '@/api/ApiClient'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

export class DepartmentsApiClient extends ApiClient {
  getDepartments(active = true): Promise<DepartmentResponse[]> {
    return this.get<DepartmentResponse[]>('/departments', {
      params: { active },
    })
  }
}

export const departmentsApiClient = new DepartmentsApiClient()

