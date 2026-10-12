import { ref } from 'vue'

import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

export type ImagePreviewInput = {
  imagePath?: string | null
  thumbnailPath?: string | null
  title: string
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
