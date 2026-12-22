import { ORDER_SOURCE_LABELS } from '@/types/order'
import { formatCurrency } from '@/utils/currency'
import { formatDateOnly } from '@/utils/date'
import type { MeasureFormat } from '../types/analytics.types'

/**
 * Etiquetas en español de las dimensiones con llaves fijas.
 * Las de texto libre (cliente, producto, categoría...) llegan tal como se guardaron.
 */
const CATEGORY_LABELS: Record<string, Record<string, string>> = {
  // Los mismos nombres de canal que Ventas
  canal: ORDER_SOURCE_LABELS,
  tipo_cliente: {
    persona: 'Persona',
    tienda: 'Tienda',
    sin_cliente: 'Sin cliente',
  },
  estado_pago: { pagada: 'Pagada', pendiente: 'Pendiente' },
  tipo_linea: {
    catalogo: 'Catálogo',
    historico: 'Histórico sin detalle',
    sin_variante: 'SKU sin variante',
  },
  vencimiento: { al_dia: 'Al día', vencida: 'Vencida', sin_fecha: 'Sin fecha' },
  tramo_mora: {
    al_dia: 'Al día',
    '1_30': '1–30 días',
    '31_60': '31–60 días',
    '61_90': '61–90 días',
    '90_mas': 'Más de 90 días',
    sin_fecha: 'Sin fecha',
  },
}

const MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]

const WEEKDAYS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
]

/** Valores de tiempo: textos ordenables como 2026-01, 2026-W02 o 2026-Q1 */
const formatTimeValue = (dimension: string, value: string): string | null => {
  switch (dimension) {
    case 'dia':
      return formatDateOnly(value, value)
    case 'semana': {
      const match = /^(\d{4})-W(\d{2})$/.exec(value)
      return match ? `Sem. ${Number(match[2])} ${match[1]}` : null
    }
    case 'mes':
    case 'mes_orden': {
      const match = /^(\d{4})-(\d{2})$/.exec(value)
      const month = match ? MONTHS[Number(match[2]) - 1] : undefined
      return match && month ? `${month} ${match[1]}` : null
    }
    case 'trimestre': {
      const match = /^(\d{4})-Q(\d)$/.exec(value)
      return match ? `T${match[2]} ${match[1]}` : null
    }
    case 'dia_semana':
      return WEEKDAYS[Number(value) - 1] ?? null
    default:
      return null
  }
}

/**
 * Texto de un valor de dimensión. `null` es un total y `""` un dato vacío.
 */
export const formatDimensionValue = (
  dimension: string,
  value: string | null
): string => {
  if (value === null) return 'Total'
  if (value === '') return 'Sin dato'
  return (
    CATEGORY_LABELS[dimension]?.[value] ??
    formatTimeValue(dimension, value) ??
    value
  )
}

/**
 * Orden natural de los valores de una dimensión: las de llaves fijas en su
 * orden lógico (Al día, 1–30, 31–60...), las demás alfabético con números en
 * orden numérico, y "Sin dato" al final. Los textos de tiempo ya se ordenan solos.
 */
export const compareDimensionValues = (
  dimension: string,
  a: string,
  b: string
): number => {
  if (a === b) return 0
  if (a === '') return 1
  if (b === '') return -1
  const fixed = CATEGORY_LABELS[dimension]
  if (fixed) {
    const order = Object.keys(fixed)
    const rank = (value: string) => {
      const index = order.indexOf(value)
      return index === -1 ? order.length : index
    }
    if (rank(a) !== rank(b)) return rank(a) - rank(b)
  }
  return a.localeCompare(b, 'es', { numeric: true })
}

const countFormat = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 2,
})
const percentFormat = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  maximumFractionDigits: 1,
})
const daysFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const compactFormat = new Intl.NumberFormat('es-CO', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/**
 * Texto de una medida: dinero en COP sin decimales, porcentajes desde una
 * fracción de 0 a 1. `null` (razón sin denominador) se muestra como guion.
 */
export const formatMeasureValue = (
  format: MeasureFormat,
  value: number | null | undefined
): string => {
  if (value === null || value === undefined) return '—'
  switch (format) {
    case 'money':
      return formatCurrency(value)
    case 'percent':
      return percentFormat.format(value)
    case 'days':
      return `${daysFormat.format(value)} días`
    default:
      return countFormat.format(value)
  }
}

/** Versión corta para los ejes del gráfico: $1,2 M, 45 %, 12 mil */
export const formatMeasureAxis = (format: MeasureFormat, value: number) => {
  if (format === 'percent') return percentFormat.format(value)
  const compact = compactFormat.format(value)
  return format === 'money' ? `$${compact}` : compact
}
