export type LocationSavePayload = {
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
}
