type FormatWeightOptions = {
  maximumFractionDigits?: number
  unit?: string
}

export function formatWeight(weight: number, options: FormatWeightOptions = {}): string {
  const { maximumFractionDigits = 2, unit } = options
  const formattedWeight = new Intl.NumberFormat('pl-PL', { maximumFractionDigits }).format(weight)

  return unit ? `${formattedWeight} ${unit}` : formattedWeight
}
