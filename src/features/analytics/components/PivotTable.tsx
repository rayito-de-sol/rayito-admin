import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'
import { formatDimensionValue, formatMeasureValue } from '../utils/format'
import type { Pivot, PivotRow } from '../utils/pivot'
import type {
  AnalyticsDataset,
  AnalyticsSort,
} from '../types/analytics.types'

interface PivotTableProps {
  pivot: Pivot
  dataset: AnalyticsDataset
  sort: AnalyticsSort | null
  /** Ordena en el servidor por una medida o una dimensión de filas */
  onSort: (by: string) => void
}

/**
 * PivotTable
 * Tabla dinámica con subtotales por el primer nivel de filas, columna Total y
 * fila Total general. Todos los números vienen del servidor.
 */
export const PivotTable = ({
  pivot,
  dataset,
  sort,
  onSort,
}: PivotTableProps) => {
  const { rowDims, colDim, measures, columnValues, rows } = pivot

  const dimensionLabel = (key: string) =>
    dataset.dimensions.find((d) => d.key === key)?.label ?? key
  const measureOf = (key: string) => dataset.measures.find((m) => m.key === key)

  const leafCount = rows.filter((row) => row.kind === 'leaf').length
  if (rowDims.length > 0 && leafCount === 0) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        No hay datos para esta consulta.
      </p>
    )
  }

  // Columnas de datos: cada valor de la dimensión de columnas y luego Total
  const columnGroups: (string | null)[] = colDim
    ? [...columnValues, null]
    : [null]

  const sortButton = (key: string, label: string, alignRight: boolean) => {
    const active = sort?.by === key
    return (
      <button
        type="button"
        onClick={() => onSort(key)}
        className={cn(
          'inline-flex items-center gap-1 select-none hover:text-foreground',
          alignRight && 'flex-row-reverse'
        )}
        aria-sort={
          active
            ? sort.direction === 'asc'
              ? 'ascending'
              : 'descending'
            : 'none'
        }
      >
        {label}
        {active ? (
          sort.direction === 'asc' ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )
        ) : (
          <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />
        )}
      </button>
    )
  }

  const rowHeads: ReactNode =
    rowDims.length > 0 ? (
      rowDims.map((dim) => (
        <TableHead key={dim} rowSpan={colDim ? 2 : 1} className="align-bottom">
          {sortButton(dim, dimensionLabel(dim), false)}
        </TableHead>
      ))
    ) : (
      <TableHead rowSpan={colDim ? 2 : 1} />
    )

  const measureHeads = (column: string | null) =>
    measures.map((key, index) => {
      const label = measureOf(key)?.label ?? key
      // Se ordena por el total de la medida, así que solo la columna Total ordena
      return (
        <TableHead
          key={`${column ?? '__total'}:${key}`}
          className={cn('text-right', index === 0 && colDim && 'border-l')}
        >
          {column === null ? sortButton(key, label, true) : label}
        </TableHead>
      )
    })

  const rowLabelCells = (row: PivotRow, index: number): ReactNode => {
    const span = Math.max(rowDims.length, 1)
    if (row.kind === 'total') {
      return <TableCell colSpan={span}>Total general</TableCell>
    }
    const [outer, inner] = rowDims
    if (row.kind === 'subtotal' && outer) {
      return (
        <TableCell colSpan={span}>
          Total {formatDimensionValue(outer, row.dims[0] ?? null)}
        </TableCell>
      )
    }
    // Con dos niveles, el valor exterior solo se escribe en la primera fila
    // de su grupo
    const previous = rows[index - 1]
    const firstOfGroup =
      !previous || previous.kind !== 'leaf' || previous.dims[0] !== row.dims[0]
    return rowDims.map((dim, level) => (
      <TableCell
        key={dim}
        className={cn('max-w-xs truncate', level === 0 && 'font-medium')}
        title={formatDimensionValue(dim, row.dims[level] ?? null)}
      >
        {level === 0 && inner && !firstOfGroup
          ? ''
          : formatDimensionValue(dim, row.dims[level] ?? null)}
      </TableCell>
    ))
  }

  return (
    <Table>
      <TableHeader>
        {colDim ? (
          <>
            <TableRow className="hover:bg-transparent">
              {rowHeads}
              {columnGroups.map((column) => (
                <TableHead
                  key={column ?? '__total'}
                  colSpan={measures.length}
                  className="border-l text-center"
                >
                  {column === null
                    ? 'Total'
                    : formatDimensionValue(colDim, column)}
                </TableHead>
              ))}
            </TableRow>
            <TableRow className="hover:bg-transparent">
              {columnGroups.flatMap((column) => measureHeads(column))}
            </TableRow>
          </>
        ) : (
          <TableRow className="hover:bg-transparent">
            {rowHeads}
            {measureHeads(null)}
          </TableRow>
        )}
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow
            key={JSON.stringify(row.dims)}
            className={cn(
              row.kind === 'subtotal' && 'bg-muted/40 font-medium',
              row.kind === 'total' && 'border-t-2 bg-muted font-semibold'
            )}
          >
            {rowLabelCells(row, index)}
            {columnGroups.flatMap((column) =>
              measures.map((key, measureIndex) => {
                const value = pivot.value(row, column, key)
                const format = measureOf(key)?.format ?? 'count'
                return (
                  <TableCell
                    key={`${column ?? '__total'}:${key}`}
                    className={cn(
                      'text-right tabular-nums',
                      measureIndex === 0 && colDim && 'border-l',
                      column === null && colDim && 'font-medium'
                    )}
                  >
                    {value === undefined ? '' : formatMeasureValue(format, value)}
                  </TableCell>
                )
              })
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
