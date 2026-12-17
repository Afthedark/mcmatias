import { Wrench } from 'lucide-react';
import { ReporteServiciosCharts } from '@/features/reportes_servicios/components/ReporteServiciosCharts';
import { ReporteServiciosFiltros } from '@/features/reportes_servicios/components/ReporteServiciosFiltros';
import { ReporteServiciosKpis } from '@/features/reportes_servicios/components/ReporteServiciosKpis';
import { ReporteServiciosTabla } from '@/features/reportes_servicios/components/ReporteServiciosTabla';
import { useReporteServicios } from '@/features/reportes_servicios/hooks/useReporteServicios';
import { Loader } from '@/shared/components/Loader';

export function ReportesServiciosPage() {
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
  } = useReporteServicios();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
          <Wrench className="h-6 w-6 text-blue-600" />
          Reportes de Servicios Técnicos
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Análisis financiero, productividad de técnicos y exportación PDF/Excel
        </p>
      </div>

      {/* Filters & Export */}
      <ReporteServiciosFiltros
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
        <Loader message="Cargando estadísticas de servicios técnicos..." />
      ) : (
        <div className="space-y-6">
          <ReporteServiciosKpis kpis={data.kpis} />
          <ReporteServiciosCharts data={data} />
          <ReporteServiciosTabla servicios={data.detalle_servicios ?? []} />
        </div>
      )}
    </div>
  );
}
