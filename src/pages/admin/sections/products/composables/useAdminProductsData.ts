import { computed, ref, type Ref } from 'vue'

import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import type {
  ProductCreatePayload,
  ProductsQuery,
} from '@/types/products/requests/products.request.types'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { ProductPatchRequest } from '@/types/products/requests/products.request.types'
import type { Container, Product, ProductAssignee } from '@/types/products/responses/products.response.types'

type UseAdminProductsDataOptions = {
  search: Ref<string>
  departmentId: Ref<number | null>
}

export function useAdminProductsData({ search, departmentId }: UseAdminProductsDataOptions) {
  const products = ref<Product[]>([])
  const departments = ref<DepartmentResponse[]>([])
  const assignees = ref<ProductAssignee[]>([])
  const containers = ref<Container[]>([])
  const selectedProduct = ref<Product | null>(null)
  const page = ref(1)
  const pageSize = ref<20 | 30 | 40>(20)
  const totalRecords = ref(0)
  const summary = ref({
    withDxf: 0,
    withAssignee: 0,
    withoutPhoto: 0,
  })
  const isLoading = ref(false)

  const totalProducts = computed(() => totalRecords.value)
  const productsWithDxf = computed(() => summary.value.withDxf)
  const productsWithAssignee = computed(() => summary.value.withAssignee)
  const productsWithoutPhoto = computed(() => summary.value.withoutPhoto)

  async function loadInitialData(): Promise<void> {
    isLoading.value = true

    try {
      const [departmentList, assigneeList, containerList] = await Promise.all([
        departmentsApiClient.getDepartments(true),
        productsApiClient.getAssignees(),
        productsApiClient.getContainers(),
      ])

      departments.value = departmentList
      assignees.value = assigneeList
      containers.value = containerList
      await loadProducts()
    } finally {
      isLoading.value = false
    }
  }

  async function loadProducts(): Promise<void> {
    isLoading.value = true

    try {
      const productPage = await productsApiClient.getProductsPage({
        ...buildProductsQuery(),
        page: page.value,
        pageSize: pageSize.value,
      })

      products.value = productPage.items
      totalRecords.value = productPage.total
      summary.value = productPage.summary
      syncSelectedProduct(productPage.items)
    } finally {
      isLoading.value = false
    }
  }

  async function createProduct(payload: ProductCreatePayload): Promise<Product> {
    return productsApiClient.addProduct(payload)
  }

  async function updateProduct(productId: number, payload: ProductPatchRequest): Promise<Product> {
    return productsApiClient.patchProduct(productId, payload)
  }

  async function getProduct(productId: number): Promise<Product> {
    return productsApiClient.getProduct(productId)
  }

  async function deleteProduct(productId: number): Promise<void> {
    await productsApiClient.deleteProduct(productId)
  }

  async function deleteProductImage(productId: number): Promise<Product> {
    return productsApiClient.deleteProductImage(productId)
  }

  async function setProductImage(productId: number, file: File): Promise<Product> {
    return productsApiClient.setProductImage(productId, file)
  }

  async function addDxfFile(productId: number, file: File): Promise<void> {
    await productsApiClient.addDxfFile(productId, file)
  }

  async function setProductionElementDxfFile(productId: number, elementId: number, file: File): Promise<void> {
    await productsApiClient.setProductionElementDxfFile(productId, elementId, file)
  }

  async function deleteProductionElementDxfFile(productId: number, elementId: number): Promise<void> {
    await productsApiClient.deleteProductionElementDxfFile(productId, elementId)
  }

  async function deleteDxfFile(productId: number, fileId: number): Promise<void> {
    await productsApiClient.deleteDxfFile(productId, fileId)
  }

  async function addManufacturingFile(productId: number, file: File): Promise<void> {
    await productsApiClient.addManufacturingFile(productId, file)
  }

  async function deleteManufacturingFile(productId: number, fileId: number): Promise<void> {
    await productsApiClient.deleteManufacturingFile(productId, fileId)
  }

  function changePage(event: { page: number; rows: number }): void {
    page.value = event.page + 1
    pageSize.value = event.rows as 20 | 30 | 40
    void loadProducts()
  }

  function resetPage(): void {
    page.value = 1
  }

  function selectProduct(product: Product | null): void {
    selectedProduct.value = product
  }

  function buildProductsQuery(): ProductsQuery {
    const query: ProductsQuery = {}
    const trimmedSearch = search.value.trim()

    if (trimmedSearch) {
      query.search = trimmedSearch
    }

    if (departmentId.value) {
      query.departmentId = departmentId.value
    }

    return query
  }

  function syncSelectedProduct(productList: Product[]): void {
    if (!selectedProduct.value) {
      selectedProduct.value = productList[0] ?? null
      return
    }

    selectedProduct.value =
      productList.find((product) => product.id === selectedProduct.value?.id) ?? productList[0] ?? null
  }

  return {
    assignees,
    containers,
    addDxfFile,
    addManufacturingFile,
    changePage,
    createProduct,
    deleteProduct,
    deleteDxfFile,
    deleteProductionElementDxfFile,
    deleteManufacturingFile,
    deleteProductImage,
    departments,
    getProduct,
    isLoading,
    loadInitialData,
    loadProducts,
    page,
    pageSize,
    products,
    productsWithAssignee,
    productsWithDxf,
    productsWithoutPhoto,
    resetPage,
    selectProduct,
    setProductionElementDxfFile,
    selectedProduct,
    setProductImage,
    totalProducts,
    totalRecords,
    updateProduct,
  }
}
