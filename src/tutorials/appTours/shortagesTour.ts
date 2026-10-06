import type { AppTourDefinition } from './appTour.types'

export const shortagesTour: AppTourDefinition = {
  steps: [
    {
      target: '[data-tour="shortages-create"]',
      title: 'Dodawanie braku',
      description: 'Dodaj nowe zgłoszenie braku ręcznie, gdy nie pochodzi ono z istniejącego zamówienia.',
      side: 'bottom',
    },
    {
      target: '[data-tour="shortages-department"]',
      title: 'Wybór działu',
      description: 'Przełącz widok na braki wybranego działu.',
      side: 'bottom',
    },
    {
      target: '[data-tour="shortages-filters"]',
      title: 'Wyszukiwanie i filtry',
      description: 'Wyszukaj brak po SKU, nazwie lub autorze oraz zawęź listę według statusu i lasera.',
      side: 'bottom',
    },
    {
      target: '[data-tour="shortages-first-row"]',
      title: 'Lista braków',
      description:
        'Braki są pogrupowane według statusu. Każda pozycja pokazuje produkt, ilość, laser, plik DXF i uwagi.',
      side: 'bottom',
    },
    {
      target: '[data-tour="shortages-status"]',
      title: 'Szybka zmiana statusu',
      description: 'Zmień status bezpośrednio na liście, aby na bieżąco pokazać postęp realizacji.',
      side: 'left',
    },
    {
      target: '[data-tour="shortages-actions"]',
      title: 'Akcje dla braku',
      description: 'Edytuj zgłoszenie, dodaj plik DXF do produktu albo zarchiwizuj brak po jego obsłużeniu.',
      side: 'left',
    },
  ],
}
