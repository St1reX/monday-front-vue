import { ApiClient } from '@/api/ApiClient'
import type {
  DriverTransportsQuery,
  DriverTriggerInput,
  ManualDriverTransportInput,
  DriverTransportStatusInput,
  DriverTransportCargoQuery,
} from '@/types/drivers/requests/drivers.request.types'
import type {
  DriverTransportCargo,
  DriverCargoOrder,
  DriverCargoLaser,
  DriverCargoDepartment,
} from '@/types/drivers/responses/driverTransportCargo.response.types'
import type {
  ActiveDriverTransport,
  DriverTransportLocation,
  DriverTransport,
  DriverTrigger,
  DriverTransportUser,
} from '@/types/drivers/responses/drivers.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export class DriversApiClient extends ApiClient {
  getCargoOrders(): Promise<DriverCargoOrder[]> {
    return this.get<DriverCargoOrder[]>('/drivers/cargo/orders')
  }
  getCargoLasers(): Promise<DriverCargoLaser[]> {
    return this.get<DriverCargoLaser[]>('/drivers/cargo/lasers')
  }
  getCargoDepartments(): Promise<DriverCargoDepartment[]> {
    return this.get<DriverCargoDepartment[]>('/drivers/cargo/departments')
  }
  getAvailableCargo(query: DriverTransportCargoQuery): Promise<DriverTransportCargo[]> {
    return this.get<DriverTransportCargo[]>('/drivers/cargo', { params: query })
  }
  cancelTransport(id: number): Promise<DriverTransport> {
    return this.post<DriverTransport, Record<string, never>>(`/drivers/transports/${id}/cancel`, {})
  }

  updateTransportStatus(id: number, input: DriverTransportStatusInput): Promise<DriverTransport> {
    return this.patch<DriverTransport, DriverTransportStatusInput>(
      `/drivers/transports/${id}/status`,
      input,
    )
  }

  getTransportLocations(): Promise<DriverTransportLocation[]> {
    return this.get<DriverTransportLocation[]>('/drivers/locations')
  }
  getActiveTransports(): Promise<ActiveDriverTransport[]> {
    return this.get<ActiveDriverTransport[]>('/drivers/transports/active')
  }
  getStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/drivers/statuses')
  }
  getDrivers(): Promise<DriverTransportUser[]> {
    return this.get<DriverTransportUser[]>('/drivers/users')
  }
  getTransports(query: DriverTransportsQuery = {}): Promise<DriverTransport[]> {
    return this.get<DriverTransport[]>('/drivers/transports', { params: query })
  }
  getTransport(id: number): Promise<DriverTransport> {
    return this.get<DriverTransport>(`/drivers/transports/${id}`)
  }
  createManualTransport(input: ManualDriverTransportInput): Promise<DriverTransport> {
    return this.post<DriverTransport, ManualDriverTransportInput>('/drivers/transports', input)
  }
  getTriggers(): Promise<DriverTrigger[]> {
    return this.get<DriverTrigger[]>('/drivers/triggers')
  }
  createTrigger(input: DriverTriggerInput): Promise<DriverTrigger> {
    return this.post<DriverTrigger, DriverTriggerInput>('/drivers/triggers', input)
  }
  updateTrigger(id: number, input: Partial<DriverTriggerInput>): Promise<DriverTrigger> {
    return this.patch<DriverTrigger, Partial<DriverTriggerInput>>(`/drivers/triggers/${id}`, input)
  }
  deactivateTrigger(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/drivers/triggers/${id}`)
  }
}
export const driversApiClient = new DriversApiClient()
