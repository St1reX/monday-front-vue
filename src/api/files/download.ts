import type { AxiosResponse } from 'axios'

export type DownloadedFile = {
  blob: Blob
  filename: string
}

export function toDownloadedFile(
  response: AxiosResponse<Blob>,
  fallbackFilename: string,
): DownloadedFile {
  return {
    blob: response.data,
    filename: getDownloadFilename(response.headers['content-disposition']) ?? fallbackFilename,
  }
}

export function getDownloadFilename(contentDisposition: string | undefined): string | null {
  const encodedMatch = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) {
    return decodeURIComponent(encodedMatch[1])
  }

  const match = contentDisposition?.match(/filename="?([^";]+)"?/i)

  return match?.[1] ?? null
}

export function saveDownloadedFile(file: DownloadedFile): void {
  const url = URL.createObjectURL(file.blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.filename
  link.click()
  URL.revokeObjectURL(url)
}
