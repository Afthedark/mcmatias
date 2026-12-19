import { ArrowLeftRight } from 'lucide-react';
import { MovimientosFiltros } from '@/features/reportes_inventario/components/MovimientosFiltros';
import { MovimientosKpis } from '@/features/reportes_inventario/components/MovimientosKpis';
import { MovimientosTable } from '@/features/reportes_inventario/components/MovimientosTable';
import { useMovimientosInventario } from '@/features/reportes_inventario/hooks/useMovimientosInventario';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function ReportesInventarioPage() {
  const {
    isSuperAdmin,
    sucursales,
    filters,
    movimientos,
    resumen,
    loading,
    downloadingFormat,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    updateFilter,
    downloadReport,
  } = useMovimientosInventario();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
          <ArrowLeftRight className="h-6 w-6 text-blue-600" />
          Reportes e Historial de Inventario (Kardex)
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Consulta histórica, auditoría de movimientos de stock y exportación PDF/Excel
        </p>
      </div>

      <MovimientosFiltros
        filters={filters}
        searchInput={searchInput}
        isSuperAdmin={isSuperAdmin}
        sucursales={sucursales}
        downloadingFormat={downloadingFormat}
        onChangeSearch={setSearchInput}
        onUpdateFilter={updateFilter}
        onDownload={(fmt) => void downloadReport(fmt)}
      />

      <MovimientosKpis resumen={resumen} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Movimientos Registrados ({totalCount})
          </h2>
        </div>

        {loading ? (
          <Loader message="Cargando movimientos de inventario..." />
        ) : (
          <MovimientosTable
            movimientos={movimientos}
            hasSearch={Boolean(
              searchInput.trim() ||
                filters.tipoMovimiento ||
                filters.sucursalId,
            )}
          />
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setCurrentPage}
          disabled={loading}
        />
      </div>
    </div>
  );
}
