const mapTilerApiKey = 'Jjj7Vyz8RDc9o8XFHd6H'
const mapTilerStyleId = '01a0ce78-32b6-7ea0-bbe5-b06d4c2b433a'

export const mapTilerStyleUrl = `https://api.maptiler.com/maps/${mapTilerStyleId}/style.json?key=${mapTilerApiKey}`

export function createMapTilerGeocodingUrl(address: string): string {
  return `https://api.maptiler.com/geocoding/${encodeURIComponent(address)}.json?key=${mapTilerApiKey}&limit=1`
}
