import { ref } from 'vue'

import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'

export type ImagePreviewInput = {
  imagePath?: string | null
  thumbnailPath?: string | null
  title: string
}

export function useImageAvailability() {
  const failedImagePaths = ref(new Set<string>())

  function isImageAvailable(imagePath: string | null | undefined): boolean {
    return Boolean(imagePath && !failedImagePaths.value.has(imagePath))
  }

  function markImageAsFailed(imagePath: string | null): void {
    if (!imagePath) return

    failedImagePaths.value = new Set([...failedImagePaths.value, imagePath])
  }

  return { isImageAvailable, markImageAsFailed }
}

export function useImagePreview() {
  const imagePreviewVisible = ref(false)
  const imagePreviewUrl = ref<string | undefined>()
  const imagePreviewTitle = ref('')

  function openImagePreview({ imagePath, thumbnailPath, title }: ImagePreviewInput): void {
    const imageUrl = resolveBackendAssetUrl(imagePath || thumbnailPath)
    if (!imageUrl) return

    imagePreviewUrl.value = imageUrl
    imagePreviewTitle.value = title
    imagePreviewVisible.value = true
  }

  return {
    imagePreviewTitle,
    imagePreviewUrl,
    imagePreviewVisible,
    openImagePreview,
  }
}
