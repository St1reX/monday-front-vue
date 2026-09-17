import { ref } from 'vue'

import type { Pallet } from '@/types/orders/responses/orders.response.types'
import { useOrderPalletsAccess } from './useOrderPalletsAccess'
import { useOrderPalletsData } from './useOrderPalletsData'
import { useOrderPalletsDialogs } from './useOrderPalletsDialogs'
import { useOrderPalletsSocket } from '../sockets/useOrderPalletsSocket'

export type { PalletForm } from './useOrderPalletsDialogs'

export function useOrderPalletsPage() {
  const data = useOrderPalletsData()
  useOrderPalletsSocket({ orderId: data.orderId, refresh: data.loadPageData })
  const workspacePallet = ref<Pallet | null>(null)
  const access = useOrderPalletsAccess({ order: data.order, workspacePallet })
  const dialogs = useOrderPalletsDialogs({
    order: data.order,
    pallets: data.pallets,
    workspacePallet,
    isOrderLocked: access.isOrderLocked,
    isWorkspaceReadonly: access.isWorkspaceReadonly,
    nextPalletName: data.nextPalletName,
    keepPalletLists: data.keepPalletLists,
    upsertPallet: data.upsertPallet,
  })

  return { ...data, ...access, ...dialogs }
}
