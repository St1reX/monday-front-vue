import { ApiClient } from '@/api/ApiClient'
import type {
  CreatePrintClientInput,
  UpdatePrintJobStatusInput,
} from '@/types/print-jobs/requests/printJobs.request.types'
import type {
  PrintClient,
  PrintDepartment,
  PrintJob,
  PrintJobsPage,
  PrintWarehouse,
} from '@/types/print-jobs/responses/printJobs.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export class PrintJobsApiClient extends ApiClient {
  getDepartments(): Promise<PrintDepartment[]> {
    return this.get<PrintDepartment[]>('/print-jobs/departments')
  }

  getWarehouses(): Promise<PrintWarehouse[]> {
    return this.get<PrintWarehouse[]>('/print-jobs/warehouses')
  }

  getStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/print-jobs/statuses')
  }

  getClients(): Promise<PrintClient[]> {
    return this.get<PrintClient[]>('/print-jobs/clients')
  }

  getJobs(params: {
    source: 'department' | 'warehouse'
    clientId?: number
    page: number
    pageSize: number
  }): Promise<PrintJobsPage> {
    return this.get<PrintJobsPage>('/print-jobs/jobs', { params })
  }

  createClient(input: CreatePrintClientInput): Promise<PrintClient> {
    return this.post<PrintClient, CreatePrintClientInput>('/print-jobs/clients', input)
  }

  deleteClient(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/print-jobs/clients/${id}`)
  }

  createJob(input: FormData): Promise<PrintJob> {
    return this.post<PrintJob, FormData>('/print-jobs/jobs', input)
  }

  updateJobStatus(id: number, input: UpdatePrintJobStatusInput): Promise<PrintJob> {
    return this.patch<PrintJob, UpdatePrintJobStatusInput>(`/print-jobs/jobs/${id}/status`, input)
  }
}

export const printJobsApiClient = new PrintJobsApiClient()
