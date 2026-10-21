export type LocationMapPoint = {
  id: string
  label: string
  kind: 'warehouse' | 'production-site' | 'contractor'
  latitude: number | null
  longitude: number | null
  address: string | null
}
