import {
  ArrowLeftRight,
  FileSpreadsheet,
  FileText,
  Filter,
  PackagePlus,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import type {
  MovimientosFilters,
  OperacionInventarioModo,
  ReportExportFormat,
} from '@/features/reportes_inventario/types/movimientos.types';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';

interface MovimientosFiltrosProps {
  filters: MovimientosFilters;
  searchInput: string;
  isSuperAdmin: boolean;
  sucursales: Sucursal[];
  downloadingFormat: ReportExportFormat | null;
  onChangeSearch: (value: string) => void;
  onUpdateFilter: <K extends keyof MovimientosFilters>(
    key: K,
    value: MovimientosFilters[K],
  ) => void;
  onOpenOperacion: (mode: OperacionInventarioModo) => void;
  onDownload: (format: ReportExportFormat) => void;
}

export function MovimientosFiltros({
  filters,
  searchInput,
  isSuperAdmin,
  sucursales,
  downloadingFormat,
  onChangeSearch,
  onUpdateFilter,
  onOpenOperacion,
  onDownload,
}: MovimientosFiltrosProps) {
  return (
    <div className="space-y-4">
      {/* Botones de Operaciones de Inventario + Exportación */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenOperacion('ingreso')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <PackagePlus className="h-4 w-4" />
            Registrar Ingreso
          </button>

          <button
            type="button"
            onClick={() => onOpenOperacion('transferencia')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <ArrowLeftRight className="h-4 w-4" />
            Cambio de Almacén
          </button>

          <button
            type="button"
            onClick={() => onOpenOperacion('ajuste')}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-700"
          >
            <Sliders className="h-4 w-4" />
            Ajuste de Inventario
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => onDownload('pdf')}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60"
          >
            <FileText className="h-4 w-4" />
            {downloadingFormat === 'pdf' ? 'Generando PDF...' : 'Exportar PDF'}
          </button>

          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => onDownload('excel')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {downloadingFormat === 'excel'
              ? 'Generando Excel...'
              : 'Exportar Excel'}
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <Filter className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Filtros de Kardex / Movimientos
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Buscar
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder="Producto, código, motivo..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => onChangeSearch('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Desde
            </label>
            <input
              type="date"
              value={filters.fechaDesde}
              onChange={(e) => onUpdateFilter('fechaDesde', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Hasta
            </label>
            <input
              type="date"
              value={filters.fechaHasta}
              onChange={(e) => onUpdateFilter('fechaHasta', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Tipo de Movimiento
            </label>
            <select
              value={filters.tipoMovimiento}
              onChange={(e) => onUpdateFilter('tipoMovimiento', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">Todos</option>
              <option value="Ingreso">Ingreso</option>
              <option value="Cambio de Almacén">Cambio de Almacén</option>
              <option value="Ajuste">Ajuste</option>
              <option value="Venta">Venta</option>
              <option value="Anulación Venta">Anulación Venta</option>
            </select>
          </div>

          {isSuperAdmin && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Sucursal
              </label>
              <select
                value={filters.sucursalId}
                onChange={(e) => onUpdateFilter('sucursalId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Todas las Sucursales</option>
                {sucursales.map((s) => (
                  <option key={s.id_sucursal} value={s.id_sucursal}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
