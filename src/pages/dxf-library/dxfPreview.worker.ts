import { Helper } from 'dxf'

export type DxfDrawing = { viewBox: string; data: string }
export type DxfPreviewResult = { path: string; drawing: DxfDrawing | null }

function draw(contents: string): DxfDrawing | null {
  const { bbox, polylines } = new Helper(contents).toPolylines()
  const width = bbox.max.x - bbox.min.x
  const height = bbox.max.y - bbox.min.y
  const size = Math.max(width, height)
  if (!Number.isFinite(size) || size <= 0) return null

  // Przeniesienie do lokalnego układu ogranicza błędy przy dużych współrzędnych.
  // W SVG oś Y biegnie w dół, odwrotnie niż w DXF.
  const scale = 10000 / size
  const paths: string[] = []
  for (const { vertices } of polylines) {
    if (vertices.length < 2) continue
    const points = vertices.map(
      ([x, y]) => Math.round((x - bbox.min.x) * scale) + ',' + Math.round((bbox.max.y - y) * scale),
    )
    paths.push('M' + points.join(' '))
  }
  if (!paths.length) return null

  return {
    viewBox: [-350, -350, width * scale + 700, height * scale + 700].join(' '),
    data: paths.join(' '),
  }
}

self.onmessage = async ({ data }: MessageEvent<{ path: string; blob: Blob }>) => {
  const result: DxfPreviewResult = { path: data.path, drawing: null }
  try {
    result.drawing = draw(await data.blob.text())
  } catch {
    // Nieobsługiwany rysunek pozostaje dostępny do pobrania.
  }
  self.postMessage(result)
}
