import { computed, ref } from 'vue'

import { ticketsApiClient } from '@/api/tickets/TicketsApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import type { Ticket, TicketStatus } from '@/types/tickets/responses/tickets.response.types'

export function useAdminTickets() {
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const tickets = ref<Ticket[]>([])
  const statuses = ref<TicketStatus[]>([])
  const selectedTicketId = ref<string | null>(null)
  const isLoading = ref(false)
  const isSaving = ref(false)
  const searchQuery = ref('')
  const departmentFilter = ref<string | null>(null)

  const selectedTicket = computed(() =>
    tickets.value.find((ticket) => ticket.id === selectedTicketId.value) ?? null,
  )
  const departments = computed(() =>
    [...new Set(tickets.value.map((ticket) => ticket.department?.name || 'Inne'))].sort((a, b) => a.localeCompare(b)),
  )
  const filteredTickets = computed(() => {
    const query = searchQuery.value.trim().toLocaleLowerCase('pl-PL')
    return tickets.value.filter((ticket) => {
      const departmentName = ticket.department?.name || 'Inne'
      const matchesDepartment = !departmentFilter.value || departmentName === departmentFilter.value
      const matchesQuery = !query || [ticket.title, ticket.createdBy || '', departmentName]
        .some((value) => value.toLocaleLowerCase('pl-PL').includes(query))
      return matchesDepartment && matchesQuery
    })
  })
  const ticketsByStatus = computed(() =>
    statuses.value.map((status) => ({
      status,
      tickets: filteredTickets.value.filter((ticket) => ticket.status.code === status.code),
    })),
  )
  const awaitingReplyCount = computed(() =>
    tickets.value.filter((ticket) => !ticket.status.isTerminal && !ticket.messages.at(-1)?.isAdmin).length,
  )
  const openTicketsCount = computed(() =>
    tickets.value.filter((ticket) => !ticket.status.isTerminal).length,
  )
  async function loadTickets(): Promise<void> {
    isLoading.value = true
    try {
      const [loadedTickets, loadedStatuses] = await Promise.all([
        ticketsApiClient.getTickets(),
        statuses.value.length ? Promise.resolve(statuses.value) : ticketsApiClient.getStatuses(),
      ])
      tickets.value = loadedTickets
      statuses.value = loadedStatuses.sort((a, b) => a.sortOrder - b.sortOrder)
    } finally {
      isLoading.value = false
    }
  }

  function selectTicket(ticket: Ticket): void {
    selectedTicketId.value = ticket.id
  }

  function closeDetails(): void {
    selectedTicketId.value = null
  }

  async function sendMessage(text: string): Promise<void> {
    if (!selectedTicket.value || !text.trim()) return
    isSaving.value = true
    try {
      await ticketsApiClient.addMessage(selectedTicket.value.id, text.trim())
      await loadTickets()
      toast.success('Odpowiedź została wysłana')
    } finally {
      isSaving.value = false
    }
  }

  async function changeStatus(ticket: Ticket, status: string): Promise<void> {
    if (ticket.status.code === status) return
    isSaving.value = true
    try {
      await ticketsApiClient.updateStatus(ticket.id, status)
      await loadTickets()
      toast.success('Zmieniono status zgłoszenia')
    } finally {
      isSaving.value = false
    }
  }

  function confirmDelete(ticket: Ticket): void {
    confirm.require({
      header: 'Usunąć zgłoszenie?',
      message: `Zgłoszenie „${ticket.title}” i cała jego rozmowa zostaną trwale usunięte.`,
      acceptLabel: 'Usuń zgłoszenie',
      accept: async () => {
        await ticketsApiClient.deleteTicket(ticket.id)
        if (selectedTicketId.value === ticket.id) closeDetails()
        await loadTickets()
        toast.success('Usunięto zgłoszenie')
      },
    })
  }

  useSocketPresence('admin-projects')
  useSocketEvent('tickets_update', () => { void loadTickets() })

  return {
    changeStatus,
    awaitingReplyCount,
    closeDetails,
    confirmDelete,
    departmentFilter,
    departments,
    filteredTickets,
    isLoading,
    isSaving,
    loadTickets,
    openTicketsCount,
    searchQuery,
    selectedTicket,
    selectTicket,
    sendMessage,
    statuses,
    tickets,
    ticketsByStatus,
  }
}
