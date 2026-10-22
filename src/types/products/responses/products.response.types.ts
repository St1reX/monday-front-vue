export type ProductFile = {
  id: number
  filePath: string
  originalName: string | null
  mimeType?: string | null
  createdAt: string
}

export type ProductAssignee = {
  id: number
  username: string
  avatar: string | null
}

export type Container = {
  id: number
  name: string
  productsCount: number
  createdAt: string
  updatedAt: string
}

export type ProductContainer = {
  containerId: number
  name: string
  quantity: number
}

export type ProductProductionElement = {
  id: number
  name: string
  warehousePosition: string | null
  currentStock: number | null
  quantityPerProduct: number
  dxfFilePath: string | null
  dxfOriginalName: string | null
}

export type Product = {
  id: number
  departmentId: number
  skuCode: string
  model: string
  manualDimensions: string | null
  manufacturing: string | null
  heightCm: number | null
  lengthCm: number | null
  widthCm: number | null
  warehousePosition: string | null
  moq: number | null
  currentStock: number | null
  minStock: number | null
  maxStock: number | null
  thumbnailPath: string | null
  imagePath: string | null
  weightKg: number | null
  assignedToId: number | null
  department: {
    id: number
    slug: string
    name: string
    shortcut: string | null
  }
  assignedTo: ProductAssignee | null
  stats: {
    totalFromShortages: number
    totalFromWholesale: number
  } | null
  dxfFiles: ProductFile[]
  manufacturingFiles: ProductFile[]
  containers: ProductContainer[]
  productionElements: ProductProductionElement[]
  createdAt: string
  updatedAt: string
}

export type ProductsPage = {
  items: Product[]
  total: number
  page: number
  pageSize: number
  summary: {
    withDxf: number
    withAssignee: number
    withoutPhoto: number
  }
}

export type ProductAssignment = {
  productId: number
  assignedTo: ProductAssignee | null
}
