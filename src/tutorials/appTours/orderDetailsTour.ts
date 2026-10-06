import type { AppTourDefinition } from './appTour.types'

export const orderDetailsTour: AppTourDefinition = {
  steps: [
    {
      target: '[data-tour="order-details-header"]',
      title: 'Realizacja zamówienia',
      description: 'Tutaj sprawdzisz nazwę i kontrahenta zamówienia. Po zakończeniu wszystkich prac użyj przycisku „Zgłoś gotowość”, aby przekazać je do magazynu.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-details-summary"]',
      title: 'Postęp i termin',
      description: 'Podsumowanie pokazuje liczbę pozycji, wymagane tempo pracy, termin oraz bieżący postęp realizacji.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-details-panels"]',
      title: 'Narzędzia zamówienia',
      description: 'Przełączaj między filtrami, dodatkowymi akcjami i kontrolą danych. W zakładce „Akcje” pobierzesz wszystkie pliki DXF albo wydrukujesz aktualnie widoczną tabelę.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-details-filters"]',
      title: 'Filtrowanie pozycji',
      description: 'Wyszukuj po SKU, modelu, osobie, laserze lub uwagach. Możesz też zawęzić listę według statusu, lasera i osoby.',
      side: 'bottom',
    },
    {
      target: '[data-tour="order-details-items"]',
      title: 'Pozycje zamówienia',
      description: 'W wierszu pozycji zmienisz status, przypisany laser i osobę. Palety dotyczą tylko zamówień standardowych; w zamówieniach małych i wewnętrznych nie przypisujesz palet ani nie są one wymagane.',
      side: 'top',
    },
    {
      target: '[data-tour="order-details-edit"]',
      title: 'Pełna edycja pozycji',
      description: 'Otwórz edycję, aby zmienić wymiar, status, laser, osobę i uwagi wybranej pozycji.',
      side: 'left',
    },
  ],
}
