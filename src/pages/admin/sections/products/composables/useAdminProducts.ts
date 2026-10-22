import { onMounted, ref, watch } from 'vue'

import { useAdminProductsContextMenu } from './useAdminProductsContextMenu'
import { useAdminProductsData } from './useAdminProductsData'
import { useAdminProductsDialogs } from './useAdminProductsDialogs'
import { useAdminProductsFilters } from './useAdminProductsFilters'

export function useAdminProducts() {
  const search = ref('')
  const departmentId = ref<number | null>(null)
  const data = useAdminProductsData({ departmentId, search })
  const filters = useAdminProductsFilters({
    departmentId,
    departments: data.departments,
    search,
  })
  const dialogs = useAdminProductsDialogs({
    createProduct: data.createProduct,
    addDxfFile: data.addDxfFile,
    addManufacturingFile: data.addManufacturingFile,
    deleteDxfFile: data.deleteDxfFile,
    deleteProductionElementDxfFile: data.deleteProductionElementDxfFile,
    deleteManufacturingFile: data.deleteManufacturingFile,
    deleteProduct: data.deleteProduct,
    deleteProductImage: data.deleteProductImage,
    getProduct: data.getProduct,
    loadProducts: data.loadProducts,
    selectProduct: data.selectProduct,
    setProductImage: data.setProductImage,
    setProductionElementDxfFile: data.setProductionElementDxfFile,
    updateProduct: data.updateProduct,
  })
  const contextMenu = useAdminProductsContextMenu({
    confirmDeleteProduct: dialogs.confirmDeleteProduct,
    openEditDialog: dialogs.openEditDialog,
  })

  let searchTimeout: ReturnType<typeof window.setTimeout> | null = null

  watch([filters.search, filters.departmentId], () => {
    if (searchTimeout) {
      window.clearTimeout(searchTimeout)
    }

    data.resetPage()
    searchTimeout = window.setTimeout(() => {
      void data.loadProducts()
    }, 500)
  })

  onMounted(() => {
    void data.loadInitialData()
  })

  return {
    ...contextMenu,
    ...dialogs,
    ...filters,
    assignees: data.assignees,
    containers: data.containers,
    changePage: data.changePage,
    departments: data.departments,
    isLoading: data.isLoading,
    page: data.page,
    pageSize: data.pageSize,
    products: data.products,
    productsWithAssignee: data.productsWithAssignee,
    productsWithDxf: data.productsWithDxf,
    productsWithoutPhoto: data.productsWithoutPhoto,
    selectedProduct: data.selectedProduct,
    totalProducts: data.totalProducts,
    totalRecords: data.totalRecords,
  }
}
