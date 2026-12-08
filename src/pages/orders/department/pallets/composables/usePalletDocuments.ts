import { getPalletConstructionWeight } from '@/constants/pallets/pallets.const'
import type { Order, Pallet, PalletItem } from '@/types/orders/responses/orders.response.types'
import { readCssColor } from '@/utils/styles/readCssColor'
import { escapeHtml } from '@/utils/formatting/stringUtils'

export function usePalletDocuments() {
  function printPackingList(order: Order, pallet: Pallet, orderWeightKg: number): void {
    openPrintDocument('Packing list', buildPackingListHtml(order, pallet, orderWeightKg))
  }

  function printPalletLabel(order: Order, pallet: Pallet): void {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const qrUrl = new URL(window.location.href)
    qrUrl.searchParams.set('pallet', pallet.name)

    printWindow.document.write(buildPalletLabelHtml(order, pallet, qrUrl.toString()))
    printWindow.document.close()
  }

  return { printPackingList, printPalletLabel }
}

function openPrintDocument(title: string, body: string): void {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  printWindow.document.write(`
    <!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 28px; color: #111827; }
          h1 { margin: 0 0 8px; font-size: 24px; }
          h2 { margin: 24px 0 8px; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 14px; }
          th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 12px; }
          th { background: #f3f4f6; }
          .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
          .meta div { border: 1px solid #d1d5db; padding: 10px; }
          .label { display: block; color: #6b7280; font-size: 11px; text-transform: uppercase; }
          .value { display: block; margin-top: 4px; font-weight: 700; }
        </style>
      </head>
      <body>${body}</body>
    </html>
  `)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
}

function buildPackingListHtml(order: Order, pallet: Pallet, orderWeightKg: number): string {
  const estimatedPalletWeightKg = pallet.summary.productsWeightKg
    + getPalletConstructionWeight(pallet.type)
    + (pallet.extraWeight ?? 0)

  return `
    <h1>Packing list</h1>
    <div class="meta">
      <div><span class="label">Zamówienie</span><span class="value">${escapeHtml(order.name || `#${order.id}`)}</span></div>
      <div><span class="label">Paleta</span><span class="value">${escapeHtml(pallet.name)}</span></div>
      <div><span class="label">Pozycje</span><span class="value">${pallet.summary.itemCount}</span></div>
      <div><span class="label">Ilość</span><span class="value">${pallet.summary.quantity} szt.</span></div>
      <div><span class="label">Przewidywana waga palety</span><span class="value">${estimatedPalletWeightKg.toFixed(2)} kg</span></div>
      <div><span class="label">Przewidywana waga całego zamówienia</span><span class="value">${orderWeightKg.toFixed(2)} kg</span></div>
    </div>
    ${buildItemsTable(pallet.items)}
  `
}

function buildPalletLabelHtml(order: Order, pallet: Pallet, qrUrl: string): string {
  const orderName = order.name || `Zamówienie #${order.id}`
  const ownerName = pallet.ownerUser?.username || '-'

  return `<!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8">
        <title>Naklejka paletowa - ${escapeHtml(pallet.name)}</title>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
        <style>
          @page { size: 100mm 80mm landscape; margin: 0; }
          * { box-sizing: border-box; }
          body { width: 100mm; height: 80mm; margin: 0; padding: 2mm; color: #000; font-family: Arial, sans-serif; }
          .label { display: flex; width: 96mm; height: 76mm; align-items: center; justify-content: space-between; gap: 4mm; padding: 4mm; border: 3px solid #000; border-radius: 2mm; }
          .details { display: flex; min-width: 0; height: 100%; flex: 1; flex-direction: column; }
          .order { overflow: hidden; font-size: 12pt; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
          .pallet { margin: auto 0; font-size: 28pt; font-weight: 900; line-height: 1.05; overflow-wrap: anywhere; }
          .owner { font-size: 14pt; font-weight: 700; }
          .date { margin-top: 2mm; padding-top: 1mm; border-top: 1px solid #ddd; font-size: 8pt; }
          #qrcode { display: grid; width: 150px; height: 150px; flex: 0 0 150px; place-items: center; }
        </style>
      </head>
      <body>
        <main class="label">
          <section class="details">
            <div class="order">${escapeHtml(orderName)}</div>
            <div class="pallet">${escapeHtml(pallet.name)}</div>
            <div class="owner">${escapeHtml(ownerName)}</div>
            <div class="date">${new Intl.DateTimeFormat('pl-PL').format(new Date())}</div>
          </section>
          <div id="qrcode" aria-label="Kod QR palety"></div>
        </main>
        <script>
          window.onload = function () {
            new QRCode(document.getElementById('qrcode'), {
              text: ${JSON.stringify(qrUrl)},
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
    </html>`
}

function buildItemsTable(items: PalletItem[]): string {
  const rows = items.map((item) => `
    <tr>
      <td>${escapeHtml(item.skuCode || '-')}</td>
      <td>${escapeHtml(item.model || '-')}</td>
      <td>${item.quantity}</td>
      <td>${item.totalWeightKg.toFixed(2)} kg</td>
    </tr>
  `).join('')

  return `
    <h2>Pozycje</h2>
    <table>
      <thead><tr><th>SKU</th><th>Model</th><th>Ilość</th><th>Waga</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="4">Brak pozycji</td></tr>'}</tbody>
    </table>
  `
}
