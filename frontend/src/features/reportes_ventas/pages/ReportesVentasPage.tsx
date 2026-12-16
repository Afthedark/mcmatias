import { BarChart3 } from 'lucide-react';
import { ReporteVentasCharts } from '@/features/reportes_ventas/components/ReporteVentasCharts';
import { ReporteVentasFiltros } from '@/features/reportes_ventas/components/ReporteVentasFiltros';
import { ReporteVentasKpis } from '@/features/reportes_ventas/components/ReporteVentasKpis';
import { useReporteVentas } from '@/features/reportes_ventas/hooks/useReporteVentas';
import { Loader } from '@/shared/components/Loader';

export function ReportesVentasPage() {
  const {
    canFilterSucursal,
    sucursales,
    filters,
    activePreset,
    data,
    loading,
    downloadingFormat,
    applyPreset,
    updateFechaDesde,
    updateFechaHasta,
    updateSucursalId,
    refresh,
    downloadReport,
  } = useReporteVentas();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
          <BarChart3 className="h-6 w-6 text-blue-600" />
          Reportes de Ventas
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Análisis de ingresos, utilidades, productos más vendidos y exportación
          PDF/Excel
        </p>
      </div>

      {/* Filters & Export */}
      <ReporteVentasFiltros
        filters={filters}
        activePreset={activePreset}
        canFilterSucursal={canFilterSucursal}
        sucursales={sucursales}
        loading={loading}
        downloadingFormat={downloadingFormat}
        onApplyPreset={applyPreset}
        onChangeFechaDesde={updateFechaDesde}
        onChangeFechaHasta={updateFechaHasta}
        onChangeSucursal={updateSucursalId}
        onRefresh={refresh}
        onDownload={(fmt) => void downloadReport(fmt)}
      />

      {loading || !data ? (
        <Loader message="Cargando estadísticas de ventas..." />
      ) : (
        <div className="space-y-6">
          <ReporteVentasKpis kpis={data.kpis} />
          <ReporteVentasCharts data={data} />
        </div>
      )}
    </div>
  );
}
