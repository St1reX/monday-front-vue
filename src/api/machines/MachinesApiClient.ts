import { ApiClient } from '@/api/ApiClient'
import type { MachineInput } from '@/types/machines/requests/machines.request.types'
import type { Machine, MachineType } from '@/types/machines/responses/machines.response.types'

export class MachinesApiClient extends ApiClient {
  getMachines(params: { type?: MachineType; active?: boolean } = {}): Promise<Machine[]> {
    return this.get<Machine[]>('/machines', { params })
  }

  createMachine(input: MachineInput): Promise<Machine> {
    return this.post<Machine, MachineInput>('/machines', input)
  }

  updateMachine(id: number, input: Partial<MachineInput>): Promise<Machine> {
    return this.patch<Machine, Partial<MachineInput>>(`/machines/${id}`, input)
  }

  deactivateMachine(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/machines/${id}`)
  }
}

export const machinesApiClient = new MachinesApiClient()
