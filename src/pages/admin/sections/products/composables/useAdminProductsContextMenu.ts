import { computed, ref } from 'vue'
import type ContextMenu from 'primevue/contextmenu'
import type { DataTableRowContextMenuEvent } from 'primevue/datatable'
import type { MenuItem } from 'primevue/menuitem'

import { saveDownloadedFile } from '@/api/files/download'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { Product } from '@/types/products/responses/products.response.types'

type UseAdminProductsContextMenuOptions = {
  openEditDialog: (product: Product) => void
  confirmDeleteProduct: (product: Product) => void
}

export function useAdminProductsContextMenu({
  openEditDialog,
  confirmDeleteProduct,
}: UseAdminProductsContextMenuOptions) {
  const contextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
  const contextMenuProduct = ref<Product | null>(null)
  const isDownloadingFiles = ref(false)
  const toast = useAppToast()

  const contextMenuItems = computed<MenuItem[]>(() => [
    {
      label: 'Edytuj produkt',
      command: () => {
        if (contextMenuProduct.value) {
          openEditDialog(contextMenuProduct.value)
        }
      },
    },
    {
      label: 'Pobierz pliki produktu',
      disabled: isDownloadingFiles.value,
      command: () => {
        if (contextMenuProduct.value) {
          void downloadProductFiles(contextMenuProduct.value)
        }
      },
    },
    {
      label: 'Usuń produkt',
      command: () => {
        if (contextMenuProduct.value) {
          confirmDeleteProduct(contextMenuProduct.value)
        }
      },
    },
  ])

  async function downloadProductFiles(product: Product): Promise<void> {
    if (isDownloadingFiles.value) return

    isDownloadingFiles.value = true
    try {
      const archive = await productsApiClient.downloadFilesArchive(product.id)
      if (!archive) {
        toast.warning('Brak plików produktu', 'Produkt nie ma dostępnych plików do pobrania.')
        return
      }

      saveDownloadedFile(archive)
    } catch {
      // Błędy żądania wyświetla wspólna obsługa klienta API.
    } finally {
      isDownloadingFiles.value = false
    }
  }

  function openContextMenu(event: DataTableRowContextMenuEvent): void {
    contextMenuProduct.value = event.data as Product
    contextMenu.value?.show(event.originalEvent)
  }

  return {
    contextMenu,
    contextMenuItems,
    contextMenuProduct,
    openContextMenu,
  }
}
