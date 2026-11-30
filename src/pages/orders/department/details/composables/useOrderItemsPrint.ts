import type { Order, OrderItem, Pallet } from '@/types/orders/responses/orders.response.types'
import { readCssColor } from '@/utils/styles/readCssColor'
import { escapeHtml } from '@/utils/formatting/stringUtils'

type PrintOrderItemsInput = {
  order: Order
  items: OrderItem[]
  pallets: Pallet[]
}

export function useOrderItemsPrint() {
  function printOrderItems({ order, items, pallets }: PrintOrderItemsInput): boolean {
    if (items.length === 0) return false

    const printWindow = window.open('', '_blank')
    if (!printWindow) return false

    printWindow.document.write(buildPrintDocument({ order, items, pallets }))
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()

    return true
  }

  return { printOrderItems }
}

function buildPrintDocument({ order, items, pallets }: PrintOrderItemsInput): string {
  const orderName = order.name || `Zamówienie #${order.id}`
  const rows = items.map((item, index) => buildItemRow(item, index, pallets)).join('')

  return `<!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(orderName)} — pozycje</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 24px; color: ${readCssColor('--app-print-text')}; font-family: Arial, sans-serif; }
          h1 { margin: 0 0 6px; font-size: 22px; }
          .meta { margin: 0 0 20px; color: #5b6475; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { padding: 8px; border: 1px solid #d9dee8; text-align: left; vertical-align: top; font-size: 12px; }
          th { background: #f3f5f8; color: #465065; font-size: 10px; text-transform: uppercase; }
          td.quantity { text-align: right; font-weight: 700; white-space: nowrap; }
          .product { font-weight: 700; }
          .sku { display: block; margin-top: 3px; color: #5b6475; font-size: 11px; }
          @media print { body { margin: 12mm; } }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(orderName)}</h1>
        <p class="meta">${escapeHtml(order.department.name)} · ${items.length} ${items.length === 1 ? 'pozycja' : 'pozycji'} · wydruk filtrowanej tabeli</p>
        <table>
          <thead>
            <tr><th>#</th><th>Produkt</th><th>Ilość</th><th>Status</th><th>Laser / gilotyna</th><th>Osoba</th><th>Paleta</th><th>Uwagi</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>`
}

function buildItemRow(item: OrderItem, index: number, pallets: Pallet[]): string {
  const assignee = item.assignedTo ?? item.product.assignedTo
  const palletName = item.palletId
    ? pallets.find((pallet) => pallet.id === item.palletId)?.name ?? `Paleta #${item.palletId}`
    : '-'

  return `<tr>
    <td>${index + 1}</td>
    <td><span class="product">${escapeHtml(item.product.model)}</span><span class="sku">${escapeHtml(item.product.skuCode)}${item.product.manualDimensions ? ` · ${escapeHtml(item.product.manualDimensions)}` : ''}</span></td>
    <td class="quantity">${item.quantity}</td>
    <td>${escapeHtml(item.status?.label ?? '-')}</td>
    <td>${escapeHtml(item.laser?.name ?? '-')}</td>
    <td>${escapeHtml(assignee?.username ?? '-')}</td>
    <td>${escapeHtml(palletName)}</td>
    <td>${escapeHtml(item.notes ?? '-')}</td>
  </tr>`
}
