import { Button } from '@/components/ui/button'
import { PRESETS, type AnalyticsPreset } from '../utils/presets'
import type { AnalyticsDataset } from '../types/analytics.types'

interface PresetBarProps {
  datasets: AnalyticsDataset[]
  onSelect: (preset: AnalyticsPreset) => void
}

/**
 * PresetBar
 * Atajos de un clic. Solo aparecen los de conjuntos que el API ofrece.
 */
export const PresetBar = ({ datasets, onSelect }: PresetBarProps) => {
  const available = PRESETS.filter((preset) =>
    datasets.some((d) => d.key === preset.dataset)
  )
  if (available.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Vistas rápidas:</span>
      {available.map((preset) => (
        <Button
          key={preset.id}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onSelect(preset)}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  )
}
