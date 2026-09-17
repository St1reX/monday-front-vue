import type { Order, Pallet, PalletItem } from '@/types/orders/responses/orders.response.types'

export function printPackingList(order: Order, pallet: Pallet): void {
  openPrintDocument('Packing list', buildPackingListHtml(order, pallet))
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

function buildPackingListHtml(order: Order, pallet: Pallet): string {
  return `
    <h1>Packing list</h1>
    <div class="meta">
      <div><span class="label">Zamówienie</span><span class="value">${escapeHtml(order.name || `#${order.id}`)}</span></div>
      <div><span class="label">Paleta</span><span class="value">${escapeHtml(pallet.name)}</span></div>
      <div><span class="label">Pozycje</span><span class="value">${pallet.summary.itemCount}</span></div>
      <div><span class="label">Ilość</span><span class="value">${pallet.summary.quantity} szt.</span></div>
    </div>
    ${buildItemsTable(pallet.items)}
  `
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

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
