import { ref } from 'vue'

import type { Product } from '@/types/products/responses/products.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

export function useAdminProductsPreview() {
  const imagePreviewTitle = ref('')
  const imagePreviewUrl = ref<string | undefined>()
  const imagePreviewVisible = ref(false)
  function getProductImageUrl(product: Product): string | undefined {
    return resolveBackendAssetUrl(product.imagePath || product.thumbnailPath)
  }

  function hasProductImage(product: Product): boolean {
    return Boolean(getProductImageUrl(product))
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
    openImagePreview,
  }
}
