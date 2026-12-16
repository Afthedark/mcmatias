import {
  ArrowUpRight,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
} from 'lucide-react';
import type {
  CobranzasFilters,
  CobranzasQuickRange,
  ReportExportFormat,
} from '@/features/reportes_cobranzas/types/cobranzas.types';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';

interface CobranzasFiltrosProps {
  filters: CobranzasFilters;
  quickRange: CobranzasQuickRange | null;
  canFilterSucursal: boolean;
  canRegistrarEgreso: boolean;
  sucursales: Sucursal[];
  loading: boolean;
  downloadingFormat: ReportExportFormat | null;
  onApplyQuickRange: (preset: CobranzasQuickRange) => void;
  onUpdateFilter: <K extends keyof CobranzasFilters>(
    key: K,
    value: CobranzasFilters[K],
  ) => void;
  onRefresh: () => void;
  onDownload: (format: ReportExportFormat) => void;
  onOpenEgresoModal: () => void;
}

export function CobranzasFiltros({
  filters,
  quickRange,
  canFilterSucursal,
  canRegistrarEgreso,
  sucursales,
  loading,
  downloadingFormat,
  onApplyQuickRange,
  onUpdateFilter,
  onRefresh,
  onDownload,
  onOpenEgresoModal,
}: CobranzasFiltrosProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Filtros de Cobranzas y Egresos
            </h2>
          </div>

          <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onApplyQuickRange('today')}
              className={[
                'px-3 py-1.5 text-xs font-semibold transition',
                quickRange === 'today'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300',
              ].join(' ')}
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => onApplyQuickRange('month')}
              className={[
                'px-3 py-1.5 text-xs font-semibold transition',
                quickRange === 'month'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300',
              ].join(' ')}
            >
              Este Mes
            </button>
          </div>
        </div>

        <div
          className={[
            'grid grid-cols-1 items-end gap-4 p-5 sm:grid-cols-2',
            canFilterSucursal ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
          ].join(' ')}
        >
          <div>
            <label
              htmlFor="cobranzaDesde"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Desde
            </label>
            <input
              id="cobranzaDesde"
              type="date"
              value={filters.fechaDesde}
              onChange={(e) => onUpdateFilter('fechaDesde', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="cobranzaHasta"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Hasta
            </label>
            <input
              id="cobranzaHasta"
              type="date"
              value={filters.fechaHasta}
              onChange={(e) => onUpdateFilter('fechaHasta', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {canFilterSucursal && (
            <div>
              <label
                htmlFor="cobranzaSucursal"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Sucursal
              </label>
              <select
                id="cobranzaSucursal"
                value={filters.sucursalId}
                onChange={(e) => onUpdateFilter('sucursalId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Todas las Sucursales</option>
                {sucursales.map((suc) => (
                  <option key={suc.id_sucursal} value={suc.id_sucursal}>
                    {suc.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              Consultar
            </button>
          </div>
        </div>
      </div>

      {/* Actions bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {canRegistrarEgreso && (
            <button
              type="button"
              onClick={onOpenEgresoModal}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
            >
              <ArrowUpRight className="h-4 w-4" />
              Registrar Egreso de Caja
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => onDownload('pdf')}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60"
          >
            <FileText className="h-4 w-4" />
            {downloadingFormat === 'pdf' ? 'Generando PDF...' : 'Exportar PDF'}
          </button>

          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => onDownload('excel')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {downloadingFormat === 'excel'
              ? 'Generando Excel...'
              : 'Exportar Excel'}
          </button>
        </div>
      </div>
    </div>
  );
}
