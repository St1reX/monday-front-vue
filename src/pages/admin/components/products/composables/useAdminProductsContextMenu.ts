import { computed, ref } from 'vue'
import type ContextMenu from 'primevue/contextmenu'
import type { DataTableRowContextMenuEvent } from 'primevue/datatable'
import type { MenuItem } from 'primevue/menuitem'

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
      label: 'Usuń produkt',
      command: () => {
        if (contextMenuProduct.value) {
          confirmDeleteProduct(contextMenuProduct.value)
        }
      },
    },
  ])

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
