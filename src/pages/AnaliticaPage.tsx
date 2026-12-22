import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { todayISO } from '@/utils/date'
import { Download } from 'lucide-react'
import {
  AnalyticsBuilder,
  AnalyticsChart,
  PivotTable,
  PresetBar,
  analyticsService,
  applyPreset,
  buildPivot,
  configForDataset,
  configToParams,
  defaultConfig,
  downloadCsv,
  normalizeConfig,
  paramsToConfig,
  pivotToCsv,
  toQuery,
  type AnalyticsConfig,
  type AnalyticsPreset,
  type AnalyticsDataset,
  type AnalyticsQuery,
  type AnalyticsResult,
} from '@/features/analytics'

interface QueryResponse {
  /** La consulta serializada que produjo esta respuesta */
  key: string
  result: AnalyticsResult | null
  error?: string
}

/**
 * AnaliticaPage
 * Constructor de tablas dinámicas sobre ventas, ventas por línea, gastos y
 * cartera. El servidor agrega y calcula subtotales y totales; la página solo
 * arma la consulta y muestra el resultado.
 */
export const AnaliticaPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [datasets, setDatasets] = useState<AnalyticsDataset[]>([])
  const [loadingDatasets, setLoadingDatasets] = useState(true)
  const [datasetsError, setDatasetsError] = useState<string | null>(null)
  // Última respuesta, con la consulta que la produjo: mientras llega la
  // siguiente se sigue mostrando la anterior, atenuada
  const [response, setResponse] = useState<QueryResponse | null>(null)
  const [retries, setRetries] = useState(0)

  useEffect(() => {
    let cancelled = false
    analyticsService
      .getDatasets()
      .then((data) => {
        if (!cancelled) setDatasets(data)
      })
      .catch((err) => {
        if (cancelled) return
        setDatasetsError(
          err instanceof Error ? err.message : 'Error al cargar la analítica'
        )
      })
      .finally(() => {
        if (!cancelled) setLoadingDatasets(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // La configuración vive en la URL. Sin ella (o con un conjunto que ya no
  // existe) se muestra la vista inicial, sin escribirla todavía.
  const parsed = paramsToConfig(searchParams)
  const parsedDataset = parsed
    ? datasets.find((d) => d.key === parsed.dataset)
    : undefined
  const config =
    parsed && parsedDataset
      ? normalizeConfig(parsed, parsedDataset)
      : defaultConfig(datasets)
  const dataset = config
    ? datasets.find((d) => d.key === config.dataset)
    : undefined

  // Los ajustes reemplazan la entrada del historial; cambiar de conjunto o de
  // atajo agrega una, para volver atrás con el navegador
  const writeConfig = (next: AnalyticsConfig, newEntry = false) =>
    setSearchParams(configToParams(next), { replace: !newEntry })

  // La consulta solo cambia con lo que va al API: cambiar el tipo de gráfico
  // no vuelve a consultar
  const queryKey = config && dataset ? JSON.stringify(toQuery(config)) : null

  useEffect(() => {
    if (!queryKey) return
    const controller = new AbortController()
    analyticsService
      .query(JSON.parse(queryKey) as AnalyticsQuery, controller.signal)
      .then((result) => setResponse({ key: queryKey, result }))
      .catch((err) => {
        if (controller.signal.aborted) return
        setResponse({
          key: queryKey,
          result: null,
          error:
            err instanceof Error ? err.message : 'Error al consultar los datos',
        })
      })
    return () => controller.abort()
  }, [queryKey, retries])

  const loading = queryKey !== null && response?.key !== queryKey
  const error = response?.key === queryKey ? response.error : undefined
  const result = response?.result ?? null

  const updateConfig = (next: AnalyticsConfig) => {
    if (dataset) writeConfig(normalizeConfig(next, dataset))
  }

  const changeDataset = (key: string) => {
    const next = datasets.find((d) => d.key === key)
    if (next && config) writeConfig(configForDataset(next, config), true)
  }

  const selectPreset = (preset: AnalyticsPreset) => {
    const presetDataset = datasets.find((d) => d.key === preset.dataset)
    if (presetDataset) {
      writeConfig(applyPreset(preset, presetDataset, config ?? undefined), true)
    }
  }

  // Clic en un encabezado: alterna la dirección, o empieza de mayor a menor
  // en una medida y alfabético en una dimensión
  const handleSort = (by: string) => {
    if (!config) return
    const direction =
      config.sort?.by === by
        ? config.sort.direction === 'asc'
          ? 'desc'
          : 'asc'
        : config.measures.includes(by)
          ? 'desc'
          : 'asc'
    updateConfig({ ...config, sort: { by, direction } })
  }

  const resultDataset = result
    ? datasets.find((d) => d.key === result.dataset)
    : undefined
  const truncatedLabel = resultDataset?.dimensions.find(
    (d) => d.key === result?.rows[0]
  )?.label
  // Con un orden pedido se respeta el del servidor
  const pivot = result ? buildPivot(result, !!config?.sort) : null

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Analítica</h1>

      {loadingDatasets && (
        <Card className="flex items-center justify-center p-12">
          <LoadingSpinner />
        </Card>
      )}

      {datasetsError && (
        <Card className="p-6">
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {datasetsError}
          </div>
        </Card>
      )}

      {datasets.length > 0 && (
        <PresetBar datasets={datasets} onSelect={selectPreset} />
      )}

      {config && dataset && (
        <AnalyticsBuilder
          datasets={datasets}
          dataset={dataset}
          config={config}
          onChange={updateConfig}
          onDatasetChange={changeDataset}
        />
      )}

      {error && (
        <Card className="p-6">
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => {
              setResponse(null)
              setRetries((n) => n + 1)
            }}
          >
            Reintentar
          </Button>
        </Card>
      )}

      {loading && !result && (
        <Card className="flex items-center justify-center p-12">
          <LoadingSpinner />
        </Card>
      )}

      {pivot && resultDataset && config && (
        <div
          className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}
        >
          <Card className="p-4">
            <AnalyticsChart
              pivot={pivot}
              dataset={resultDataset}
              chart={config.chart}
              measure={config.chartMeasure}
              onChartChange={(chart) => updateConfig({ ...config, chart })}
              onMeasureChange={(chartMeasure) =>
                updateConfig({ ...config, chartMeasure })
              }
            />
          </Card>

          <div className="flex flex-wrap items-center gap-2">
            {result?.truncated && (
              <p className="text-sm text-muted-foreground">
                Se muestran solo los primeros valores de{' '}
                {truncatedLabel?.toLowerCase()}; los totales incluyen todos los
                datos.
              </p>
            )}
            <Button
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={() =>
                downloadCsv(
                  `analitica-${resultDataset.key}-${todayISO()}.csv`,
                  pivotToCsv(pivot, resultDataset)
                )
              }
            >
              <Download className="mr-2 h-4 w-4" />
              Exportar CSV
            </Button>
          </div>

          <Card className="overflow-hidden p-0">
            <PivotTable
              pivot={pivot}
              dataset={resultDataset}
              sort={config.sort}
              onSort={handleSort}
            />
          </Card>
        </div>
      )}
    </div>
  )
}
