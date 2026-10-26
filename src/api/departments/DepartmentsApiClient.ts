import { ApiClient } from '@/api/ApiClient'
import type {
  DepartmentInput,
  UpdateDepartmentSettingsInput,
} from '@/types/departments/requests/departments.request.types'
import type {
  DepartmentResponse,
  DepartmentSettings,
  DepartmentSettingsOptions,
} from '@/types/departments/responses/departments.response.types'

export class DepartmentsApiClient extends ApiClient {
  getDepartments(active = true): Promise<DepartmentResponse[]> {
    return this.get<DepartmentResponse[]>('/departments', {
      params: { active },
    })
  }

  getSettings(): Promise<DepartmentSettingsOptions> {
    return this.get<DepartmentSettingsOptions>('/departments/admin-settings')
  }

  createDepartment(input: DepartmentInput): Promise<DepartmentResponse> {
    return this.post<DepartmentResponse, DepartmentInput>('/departments', input)
  }

  updateDepartment(id: number, input: DepartmentInput): Promise<DepartmentSettings> {
    return this.patch<DepartmentSettings, DepartmentInput>(`/departments/${id}`, input)
  }

  updateSettings(id: number, input: UpdateDepartmentSettingsInput): Promise<DepartmentSettings> {
    return this.patch<DepartmentSettings, UpdateDepartmentSettingsInput>(
      `/departments/${id}`,
      input,
    )
  }
}

export const departmentsApiClient = new DepartmentsApiClient()
