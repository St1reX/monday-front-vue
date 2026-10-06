import type { AppTourDefinition } from './appTour.types'

export const laserTour: AppTourDefinition = {
  steps: [
    {
      target: '[data-tour="laser-machine"]',
      title: 'Wybór lasera',
      description: 'Przełącz kolejkę między aktywnymi laserami.',
      side: 'bottom',
    },
    {
      target: '[data-tour="laser-source"]',
      title: 'Źródło pozycji',
      description: 'Wybierz, czy chcesz zobaczyć pozycje z zamówień, braki czy całą kolejkę.',
      side: 'bottom',
    },
    {
      target: '[data-tour="laser-filters"]',
      title: 'Wyszukiwanie i filtry',
      description: 'Wyszukaj produkt po nazwie, SKU, wymiarze lub zamówieniu i zawęź listę do działu albo zamówienia.',
      side: 'bottom',
    },
    {
      target: '[data-tour="laser-queue"]',
      title: 'Kolejka cięcia',
      description: 'Pozycje są pogrupowane według zamówienia. Otwórz zdjęcie, przejdź do zamówienia, skopiuj SKU lub uzupełnij plik DXF.',
      side: 'right',
    },
  ],
}
