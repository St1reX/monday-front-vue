export type MultipartPayload = Record<string, MultipartValue>

export type MultipartValue =
  | string
  | number
  | boolean
  | File
  | Blob
  | object
  | null
  | undefined
  | readonly (File | Blob | object)[]

export type MultipartOptions = {
  fileFields?: Record<string, string>
  jsonFields?: readonly string[]
}

export function createMultipartFormData(
  payload: MultipartPayload,
  options: MultipartOptions = {},
): FormData {
  const formData = new FormData()

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    const fieldName = options.fileFields?.[key] ?? key

    if (options.jsonFields?.includes(key)) {
      formData.append(fieldName, JSON.stringify(value))
      return
    }

    if (Array.isArray(value)) {
      value.forEach((file) => formData.append(fieldName, file as Blob))
      return
    }

    if (value instanceof Blob) {
      formData.append(fieldName, value)
      return
    }

    formData.append(fieldName, String(value))
  })

  return formData
}
