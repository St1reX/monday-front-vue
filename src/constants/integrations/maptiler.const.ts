const mapTilerApiKey = 'Jjj7Vyz8RDc9o8XFHd6H'
const mapTilerStyleId = '01a0ce9d-e747-7087-8396-0efdf72776df'

export const mapTilerStyleUrl = `https://api.maptiler.com/maps/${mapTilerStyleId}/style.json?key=${mapTilerApiKey}`

export function createMapTilerGeocodingUrl(address: string): string {
  return `https://api.maptiler.com/geocoding/${encodeURIComponent(address)}.json?key=${mapTilerApiKey}&limit=1`
}
