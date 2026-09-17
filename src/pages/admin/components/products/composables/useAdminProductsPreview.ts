import { ref } from 'vue'

import type { Product } from '@/types/products/responses/products.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

export function useAdminProductsPreview() {
  const imagePreviewTitle = ref('')
  const imagePreviewUrl = ref<string | undefined>()
  const imagePreviewVisible = ref(false)
  const failedImageUrls = ref(new Set<string>())

  function getProductImageUrl(product: Product): string | undefined {
    const imageUrl = resolveBackendAssetUrl(product.imagePath || product.thumbnailPath)

    return imageUrl && !failedImageUrls.value.has(imageUrl) ? imageUrl : undefined
  }

  function hasProductImage(product: Product): boolean {
    return Boolean(getProductImageUrl(product))
  }

  function markProductImageAsFailed(product: Product): void {
    const imageUrl = resolveBackendAssetUrl(product.imagePath || product.thumbnailPath)

    if (!imageUrl) {
      return
    }

    failedImageUrls.value = new Set(failedImageUrls.value).add(imageUrl)
  }

  function openImagePreview(product: Product): void {
    const imageUrl = getProductImageUrl(product)

    if (!imageUrl) {
      return
    }

    imagePreviewTitle.value = product.model
    imagePreviewUrl.value = imageUrl
    imagePreviewVisible.value = true
  }

  return {
    getProductImageUrl,
    hasProductImage,
    imagePreviewTitle,
    imagePreviewUrl,
    imagePreviewVisible,
    markProductImageAsFailed,
    openImagePreview,
  }
}
