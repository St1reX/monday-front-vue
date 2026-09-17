import { ApiClient } from '@/api/ApiClient'
import type {
  ScheduleEntriesQuery,
  ScheduleEntryInput,
  ScheduleEntryPatchInput,
} from '@/types/schedule/requests/schedule.request.types'
import type {
  ScheduleDepartment,
  ScheduleEntry,
} from '@/types/schedule/responses/schedule.response.types'

export class ScheduleApiClient extends ApiClient {
  getDepartments(): Promise<ScheduleDepartment[]> {
    return this.get<ScheduleDepartment[]>('/schedule/departments')
  }

  getEntries(query: ScheduleEntriesQuery): Promise<ScheduleEntry[]> {
    return this.get<ScheduleEntry[]>('/schedule/entries', {
      params: query,
    })
  }

  addEntry(input: ScheduleEntryInput): Promise<ScheduleEntry> {
    return this.post<ScheduleEntry, ScheduleEntryInput>('/schedule/entries', input)
  }

  patchEntry(id: number, input: ScheduleEntryPatchInput): Promise<ScheduleEntry> {
    return this.patch<ScheduleEntry, ScheduleEntryPatchInput>(`/schedule/entries/${id}`, input)
  }

  deleteEntry(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/schedule/entries/${id}`)
  }
}

export const scheduleApiClient = new ScheduleApiClient()
