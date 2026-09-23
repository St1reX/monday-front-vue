import { ApiClient } from '@/api/ApiClient'
import type {
  ContractorsQuery,
  ContractorPatchPayload,
  ContractorSavePayload,
} from '@/types/contractors/requests/contractors.request.types'
import type {
  ContractorCourierOption,
  Contractor,
  DeleteContractorResponse,
} from '@/types/contractors/responses/contractors.response.types'

export class ContractorsApiClient extends ApiClient {
  getContractors(query: ContractorsQuery = {}): Promise<Contractor[]> {
    return this.get<Contractor[]>('/contractors', {
      params: query,
    })
  }

  getContractor(contractorId: number): Promise<Contractor> {
    return this.get<Contractor>(`/contractors/${contractorId}`)
  }

  getCourierOptions(): Promise<ContractorCourierOption[]> {
    return this.get<ContractorCourierOption[]>('/contractors/couriers')
  }

  addContractor(payload: ContractorSavePayload): Promise<Contractor> {
    return this.postMultipart<Contractor>('/contractors', payload)
  }

  patchContractor(contractorId: number, payload: ContractorPatchPayload): Promise<Contractor> {
    return this.patchMultipart<Contractor>(`/contractors/${contractorId}`, payload)
  }

  deleteContractor(contractorId: number): Promise<DeleteContractorResponse> {
    return this.delete<DeleteContractorResponse>(`/contractors/${contractorId}`)
  }
}

export const contractorsApiClient = new ContractorsApiClient()
