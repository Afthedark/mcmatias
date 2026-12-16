import { useState } from 'react';
import { Banknote, Store } from 'lucide-react';
import { RegistrarEgresoModal } from '@/features/caja/components/RegistrarEgresoModal';
import { CobranzasCharts } from '@/features/reportes_cobranzas/components/CobranzasCharts';
import { CobranzasFiltros } from '@/features/reportes_cobranzas/components/CobranzasFiltros';
import { CobranzasKpis } from '@/features/reportes_cobranzas/components/CobranzasKpis';
import { CobranzasMovimientosTabs } from '@/features/reportes_cobranzas/components/CobranzasMovimientosTabs';
import { useReporteCobranzas } from '@/features/reportes_cobranzas/hooks/useReporteCobranzas';
import { Loader } from '@/shared/components/Loader';

export function ReportesCobranzasPage() {
  const {
    canFilterSucursal,
    canRegistrarEgreso,
    sucursales,
    filters,
    quickRange,
    data,
    loading,
    downloadingFormat,
    applyQuickRange,
    updateFilter,
    refresh,
    downloadReport,
    anularEgreso,
  } = useReporteCobranzas();

  const [egresoModalOpen, setEgresoModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Banknote className="h-6 w-6 text-blue-600" />
            Cobranzas y Egresos de Caja
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Reporte por rango de fechas (por defecto del día), salidas de dinero
            con nota y exportación PDF/Excel
          </p>
        </div>

        {data && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
            <Store className="h-4 w-4" />
            <span>
              Sucursal: {data.nombre_sucursal} • {data.etiqueta_periodo}
            </span>
          </div>
        )}
      </div>

      <CobranzasFiltros
        filters={filters}
        quickRange={quickRange}
        canFilterSucursal={canFilterSucursal}
        canRegistrarEgreso={canRegistrarEgreso}
        sucursales={sucursales}
        loading={loading}
        downloadingFormat={downloadingFormat}
        onApplyQuickRange={applyQuickRange}
        onUpdateFilter={updateFilter}
        onRefresh={refresh}
        onDownload={(fmt) => void downloadReport(fmt)}
        onOpenEgresoModal={() => setEgresoModalOpen(true)}
      />

      {loading || !data ? (
        <Loader message="Cargando reporte de cobranzas y egresos..." />
      ) : (
        <div className="space-y-6">
          <CobranzasKpis kpis={data.kpis} />
          <CobranzasCharts data={data} />
          <CobranzasMovimientosTabs
            cobranzas={data.movimientos_cobranzas}
            egresos={data.movimientos_egresos}
            onAnularEgreso={(egreso) => void anularEgreso(egreso)}
          />
        </div>
      )}

      <RegistrarEgresoModal
        isOpen={egresoModalOpen}
        idSucursal={
          canFilterSucursal && filters.sucursalId
            ? Number(filters.sucursalId)
            : undefined
        }
        onClose={() => setEgresoModalOpen(false)}
        onSaved={refresh}
      />
    </div>
  );
}
