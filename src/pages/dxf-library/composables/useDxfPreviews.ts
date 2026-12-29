import { shallowReactive, watch } from 'vue'

import { dxfLibraryApiClient } from '@/api/dxf-library/DxfLibraryApiClient'
import { saveDownloadedFile } from '@/api/files/download'
import type { DxfLibraryFile } from '@/types/dxf-library/responses/dxfLibrary.response.types'
import type { DxfDrawing, DxfPreviewResult } from '../dxfPreview.worker'

export function useDxfPreviews(files: () => DxfLibraryFile[]) {
  const drawings = shallowReactive(new Map<string, DxfDrawing | null>())
  const originals = new Map<string, Blob>()

  watch(
    files,
    (page, _, onCleanup) => {
      const controller = new AbortController()
      const worker = new Worker(new URL('../dxfPreview.worker.ts', import.meta.url), {
        type: 'module',
      })

      onCleanup(() => {
        controller.abort()
        worker.terminate()
        originals.clear()
        drawings.clear()
      })

      worker.onmessage = ({ data }: MessageEvent<DxfPreviewResult>) => {
        drawings.set(data.path, data.drawing)
      }
      worker.onerror = () => {
        for (const { path } of page) {
          if (!drawings.has(path)) drawings.set(path, null)
        }
      }

      for (const { path } of page) {
        dxfLibraryApiClient
          .getFile(path, controller.signal)
          .then((blob) => {
            if (controller.signal.aborted) return
            originals.set(path, blob)
            worker.postMessage({ path, blob })
          })
          .catch(() => {
            if (!controller.signal.aborted) drawings.set(path, null)
          })
      }
    },
    { immediate: true },
  )

  async function download(file: DxfLibraryFile) {
    const blob = originals.get(file.path) ?? (await dxfLibraryApiClient.getFile(file.path))
    saveDownloadedFile({ blob, filename: file.name })
  }

  return { drawings, download }
}
