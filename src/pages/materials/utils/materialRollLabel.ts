import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import { readCssColor } from '@/utils/styles/readCssColor'
import { formatDate } from '@/utils/date/formatDate'
import { escapeHtml } from '@/utils/formatting/stringUtils'

export function printMaterialRollLabel(roll: MaterialRoll): void {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  const qrUrl = new URL('/materialy', window.location.origin)
  qrUrl.searchParams.set('materialRollId', String(roll.id))
  qrUrl.searchParams.set('install', 'true')

  printWindow.document.write(`<!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8">
        <title>Etykieta wałka - ${escapeHtml(roll.number)}</title>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
        <style>
          @page { size: 100mm 80mm landscape; margin: 0; }
          * { box-sizing: border-box; }
          body { width: 100mm; height: 80mm; margin: 0; padding: 2mm; color: #000; font-family: Arial, sans-serif; }
          .label { display: flex; width: 96mm; height: 76mm; align-items: center; justify-content: space-between; gap: 4mm; padding: 4mm; border: 3px solid #000; border-radius: 2mm; }
          .details { display: grid; min-width: 0; flex: 1; gap: 2mm; }
          h1 { margin: 0 0 1mm; font-size: 20pt; line-height: 1.05; overflow-wrap: anywhere; }
          .info { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1mm 4mm; font-size: 9pt; font-weight: 700; }
          .info span { display: block; }
          .info small { display: block; color: #444; font-size: 7pt; font-weight: 400; }
          #qrcode { display: grid; width: 150px; height: 150px; flex: 0 0 150px; place-items: center; }
        </style>
      </head>
      <body>
        <main class="label">
          <section class="details">
            <h1>Wałek: ${escapeHtml(roll.number)}</h1>
            <div class="info">
              <span><small>Data przyjęcia</small>${escapeHtml(formatDate(roll.receivedDate))}</span>
              <span><small>Gatunek</small>${escapeHtml(roll.grade || '-')}</span>
              <span><small>Waga</small>${roll.weight} t</span>
              <span><small>Szerokość</small>${roll.width} mm</span>
              <span><small>Grubość</small>${roll.thickness} mm</span>
              <span><small>Twardość</small>${roll.hardness} HW</span>
            </div>
          </section>
          <div id="qrcode" aria-label="Kod QR wałka"></div>
        </main>
        <script>
          window.onload = function () {
            new QRCode(document.getElementById('qrcode'), {
              text: ${JSON.stringify(qrUrl.toString())},
              width: 150,
              height: 150,
              colorDark: '#000000',
              colorLight: ${JSON.stringify(readCssColor('--color-white'))},
              correctLevel: QRCode.CorrectLevel.M
            })
            window.setTimeout(function () { window.print(); window.close() }, 1000)
          }
        <\/script>
      </body>
    </html>`)
  printWindow.document.close()
}
