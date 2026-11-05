import { ApiClient } from '@/api/ApiClient'
import type { DailyMemeUploadResponse } from '@/types/daily-memes/responses/dailyMemes.response.types'

export class DailyMemesApiClient extends ApiClient {
  upload(image: File): Promise<DailyMemeUploadResponse> {
    return this.postMultipart<DailyMemeUploadResponse>('/daily-memes', { image }, undefined, {
      showErrorToast: false,
      timeout: 120_000,
    })
  }
}

export const dailyMemesApiClient = new DailyMemesApiClient()
