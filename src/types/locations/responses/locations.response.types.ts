export type LocationKind = 'production-site' | 'warehouse'

export type LocationResponse = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  street: string | null
  buildingNumber: string | null
  city: string | null
  postalCode: string | null
  countryCode: string
  latitude: number | null
  longitude: number | null
  createdAt: string
  updatedAt: string
}
