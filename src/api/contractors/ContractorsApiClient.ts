import { ApiClient } from '@/api/ApiClient'
import type {
  ContractorFormRequest,
  ContractorPatchRequest,
} from '@/types/contractors/requests/contractors.request.types'
import type {
  ContractorCourierOption,
  Contractor,
  DeleteContractorResponse,
} from '@/types/contractors/responses/contractors.response.types'

export type ContractorsQuery = {
  active?: boolean
}

export type ContractorSavePayload = ContractorFormRequest & {
  photo?: File | null
}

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
    return this.post<Contractor, FormData>('/contractors', toContractorFormData(payload))
  }

  patchContractor(contractorId: number, payload: ContractorPatchRequest & { photo?: File | null }): Promise<Contractor> {
    return this.patch<Contractor, FormData>(`/contractors/${contractorId}`, toContractorFormData(payload))
  }

  deleteContractor(contractorId: number): Promise<DeleteContractorResponse> {
    return this.delete<DeleteContractorResponse>(`/contractors/${contractorId}`)
  }
}

export const contractorsApiClient = new ContractorsApiClient()

function toContractorFormData(payload: ContractorPatchRequest & { photo?: File | null }): FormData {
  const formData = new FormData()
  const { photo, ...contractorPayload } = payload

  Object.entries(contractorPayload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    formData.append(key, String(value))
  })

  if (photo) {
    formData.append('photo', photo)
  }

  return formData
}
