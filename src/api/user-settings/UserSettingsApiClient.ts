import { ApiClient } from '@/api/ApiClient'
import type {
  ChangePasswordInput,
  SaveUserSettingInput,
} from '@/types/user-settings/userSettings.request.types'
import type {
  ChangePasswordResponse,
  UploadAvatarResponse,
  UserSettingResponse,
  UserSettingsResponse,
} from '@/types/user-settings/userSettings.response.types'

export class UserSettingsApiClient extends ApiClient {
  getSettings(): Promise<UserSettingsResponse> {
    return this.get<UserSettingsResponse>('/user-settings')
  }

  saveSetting(input: SaveUserSettingInput): Promise<UserSettingResponse> {
    return this.post<UserSettingResponse, SaveUserSettingInput>('/user-settings', input)
  }

  changePassword(input: ChangePasswordInput): Promise<ChangePasswordResponse> {
    return this.post<ChangePasswordResponse, ChangePasswordInput>('/auth/change-password', input)
  }

  uploadAvatar(file: File): Promise<UploadAvatarResponse> {
    const formData = new FormData()
    formData.append('avatar', file)

    return this.post<UploadAvatarResponse, FormData>('/auth/upload-avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }
}

export const userSettingsApiClient = new UserSettingsApiClient()
