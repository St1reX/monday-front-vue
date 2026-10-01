const mapTilerApiKey = import.meta.env.VITE_MAPTILER_API_KEY
const mapTilerStyleId = import.meta.env.VITE_MAPTILER_STYLE_ID

export const mapTilerStyleUrl = `https://api.maptiler.com/maps/${mapTilerStyleId}/style.json?key=${mapTilerApiKey}`
