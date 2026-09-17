import { ApiClient } from '@/api/ApiClient'
import type { SaveUserSettingInput } from '@/types/user-settings/requests/userSettings.request.types'
import type {
  UploadAvatarResponse,
  UserSettingResponse,
  UserSettingsResponse,
} from '@/types/user-settings/responses/userSettings.response.types'

export class UserSettingsApiClient extends ApiClient {
  getSettings(): Promise<UserSettingsResponse> {
    return this.get<UserSettingsResponse>('/user-settings')
  }

  saveSetting(input: SaveUserSettingInput): Promise<UserSettingResponse> {
    return this.post<UserSettingResponse, SaveUserSettingInput>('/user-settings', input)
  }

  uploadAvatar(file: File): Promise<UploadAvatarResponse> {
    const formData = new FormData()
    formData.append('avatar', file)

    return this.post<UploadAvatarResponse, FormData>('/user-settings/avatar', formData)
  }
}

export const userSettingsApiClient = new UserSettingsApiClient()
