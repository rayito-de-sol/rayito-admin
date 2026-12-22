import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { X } from 'lucide-react'

interface KeyOption {
  key: string
  label: string
}

interface KeyListPickerProps {
  id?: string
  /** Opciones que se pueden agregar, más las ya elegidas (para sus etiquetas) */
  options: KeyOption[]
  selected: string[]
  max: number
  onChange: (keys: string[]) => void
  addPlaceholder: string
  /** Numera los chips cuando el orden es el nivel (filas) */
  numbered?: boolean
}

/**
 * KeyListPicker
 * Lista ordenada de llaves (dimensiones o medidas) como chips que se quitan,
 * con un desplegable para agregar hasta `max`. El orden importa: la primera
 * fila es el nivel exterior de la tabla.
 */
export const KeyListPicker = ({
  id,
  options,
  selected,
  max,
  onChange,
  addPlaceholder,
  numbered = false,
}: KeyListPickerProps) => {
  const labelOf = (key: string) =>
    options.find((option) => option.key === key)?.label ?? key
  const available = options.filter((option) => !selected.includes(option.key))

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selected.map((key, index) => (
        <Badge key={key} variant="secondary" className="gap-1 py-1 pr-1">
          {numbered && selected.length > 1 && (
            <span className="text-muted-foreground">{index + 1}.</span>
          )}
          {labelOf(key)}
          <button
            type="button"
            onClick={() => onChange(selected.filter((k) => k !== key))}
            className="rounded p-0.5 hover:bg-background"
            aria-label={`Quitar ${labelOf(key)}`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {selected.length < max && available.length > 0 && (
        <Select
          value=""
          onValueChange={(key) => onChange([...selected, key])}
        >
          <SelectTrigger id={id} className="w-44">
            <SelectValue placeholder={addPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {available.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}
