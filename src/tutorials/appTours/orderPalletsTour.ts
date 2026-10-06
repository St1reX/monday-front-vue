import type { AppTourDefinition } from './appTour.types'

export const orderPalletsTour: AppTourDefinition = {
  steps: [
    {
      target: '[data-tour="order-pallets-header"]',
      title: 'Palety zamówienia standardowego',
      description: 'Ten widok służy wyłącznie zamówieniom standardowym. Zamówienia małe i wewnętrzne nie korzystają z palet, więc nie wymagają pracy w tym widoku.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-pallets-add"]',
      title: 'Dodawanie palety',
      description: 'Przycisk „Dodaj paletę” pozwala utworzyć nową paletę albo przypisać gotową paletę z magazynu do tego zamówienia.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-pallets-summary"]',
      title: 'Podsumowanie pakowania',
      description: 'Sprawdzisz liczbę palet oraz łączną liczbę i wagę przypisanych pozycji.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-pallets-table"]',
      title: 'Lista palet',
      description: 'Każdy wiersz pokazuje status palety, liczbę pozycji, ilość oraz wagę. Paleta współdzielona należy do innego działu, dlatego jej zakres edycji może być ograniczony.',
      side: 'top',
    },
    {
      target: '[data-tour="order-pallets-workspace"]',
      title: 'Zawartość i parametry palety',
      description: 'Otwórz przestrzeń palety, aby przypisać lub przenieść pozycje oraz uzupełnić jej parametry. Ukończone palety są tylko do podglądu.',
      side: 'left',
    },
    {
      target: '[data-tour="order-pallets-documents"]',
      title: 'Dokumenty palety',
      description: 'Wydrukuj listę pakową albo etykietę z kodem QR dla wybranej palety.',
      side: 'left',
    },
    {
      target: '[data-tour="order-pallets-ready"]',
      title: 'Zakończenie palety',
      description: 'Zakończ paletę dopiero po sprawdzeniu wszystkich pozycji. Po ukończeniu nie można już zmieniać jej danych ani zawartości.',
      side: 'left',
    },
  ],
}
