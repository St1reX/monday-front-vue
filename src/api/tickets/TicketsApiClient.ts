import { ApiClient } from '@/api/ApiClient'
import type { Ticket, TicketMessage, TicketStatus } from '@/types/tickets/responses/tickets.response.types'

export class TicketsApiClient extends ApiClient {
  getTickets(): Promise<Ticket[]> {
    return this.get<Ticket[]>('/tickets')
  }

  getStatuses(): Promise<TicketStatus[]> {
    return this.get<TicketStatus[]>('/tickets/statuses')
  }

  addMessage(id: string, text: string): Promise<TicketMessage> {
    return this.post(`/tickets/${id}/messages`, { text })
  }

  updateStatus(id: string, status: string): Promise<Ticket> {
    return this.patch(`/tickets/${id}/status`, { status })
  }

  deleteTicket(id: string): Promise<void> {
    return this.delete(`/tickets/${id}`)
  }
}

export const ticketsApiClient = new TicketsApiClient()
