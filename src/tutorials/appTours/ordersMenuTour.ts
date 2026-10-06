import type { AppTourDefinition } from './appTour.types'

export const ordersMenuTour: AppTourDefinition = {
  steps: [
    {
      target: '[data-tour="orders-department"]',
      title: 'Wybór działu',
      description: 'Wybierz dział, którego aktywne zamówienia chcesz zobaczyć.',
      side: 'bottom',
    },
    {
      target: '[data-tour="orders-type"]',
      title: 'Typ zamówienia',
      description: 'Filtruj zamówienia według typu: standardowe, małe albo wewnętrzne.',
      side: 'bottom',
    },
    {
      target: '[data-tour="orders-status"]',
      title: 'Status',
      description: 'Zawęź listę do zamówień o wybranym statusie realizacji.',
      side: 'bottom',
    },
    {
      target: '[data-tour="orders-company"]',
      title: 'Firma',
      description: 'Wybierz firmę, aby zobaczyć wyłącznie jej zamówienia.',
      side: 'bottom',
    },
    {
      target: '[data-tour="orders-deadline"]',
      title: 'Termin',
      description:
        'Tutaj sprawdzisz termin zamówienia oraz informację, ile czasu pozostało do jego realizacji.',
      side: 'left',
    },
    {
      target: '[data-tour="orders-edit"]',
      title: 'Edycja zamówienia',
      description: 'Edytuj termin i uwagi dla wybranego zamówienia.',
      side: 'left',
    },
    {
      target: '[data-tour="orders-chat"]',
      title: 'Czat zamówienia',
      description: 'Otwórz rozmowę dotyczącą wybranego zamówienia.',
      side: 'left',
    },
    {
      target: '[data-tour="orders-duplicates"]',
      title: 'Duplikaty',
      description: 'Sprawdź produkty, które występują w kilku aktywnych zamówieniach.',
      side: 'bottom',
    },
  ],
}
