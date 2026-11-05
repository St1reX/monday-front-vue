import { dailyMemesApiClient } from '@/api/daily-memes/DailyMemesApiClient'
import type { ConsoleCommandContext } from '../console.types'

export function useDailyMemeCommand({ writeResponse, runAsync }: ConsoleCommandContext) {
  function uploadDailyMeme(): void {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.png,.jpg,.jpeg,.gif'
    input.addEventListener('cancel', () => writeResponse('Anulowano wybór obrazka.', 'muted'), {
      once: true,
    })
    input.addEventListener(
      'change',
      () => {
        const file = input.files?.[0]
        if (!file) return

        if (
          !/\.(png|jpe?g|gif)$/i.test(file.name) ||
          file.size === 0 ||
          file.size > 20 * 1024 * 1024
        ) {
          writeResponse('Wybierz niepusty plik PNG, JPEG lub GIF o rozmiarze do 20 MB.', 'error')
          return
        }

        void runAsync(async () => {
          writeResponse(`Przesyłanie obrazka „${file.name}”…`, 'muted')
          await dailyMemesApiClient.upload(file)
          writeResponse(
            `Dodano „${file.name}” do puli daily meme. Losowanie codziennie o 20:10 czasu polskiego.`,
          )
        }, 'Nie udało się przesłać obrazka.')
      },
      { once: true },
    )
    input.click()
  }

  return { uploadDailyMeme }
}
