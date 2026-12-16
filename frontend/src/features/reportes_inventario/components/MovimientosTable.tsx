import type {
  MovimientoInventarioItem,
  TipoMovimientoInventario,
} from '@/features/reportes_inventario/types/movimientos.types';
import { formatDateTime } from '@/shared/utils/formatters';

interface MovimientosTableProps {
  movimientos: MovimientoInventarioItem[];
  hasSearch: boolean;
}

function getBadgeClass(tipo: TipoMovimientoInventario): string {
  switch (tipo) {
    case 'Ingreso':
    case 'Cambio de Almacén (Entrada)':
    case 'Anulación Venta':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'Cambio de Almacén (Salida)':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300';
    case 'Ajuste':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300';
    case 'Venta':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function MovimientosTable({
  movimientos,
  hasSearch,
}: MovimientosTableProps) {
  if (movimientos.length === 0) {
    return (
      <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {hasSearch
          ? 'No se encontraron movimientos con los filtros seleccionados.'
          : 'Aún no hay movimientos de inventario registrados en este periodo.'}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3">Producto</th>
            <th className="px-4 py-3">Tipo</th>
            <th className="px-4 py-3">Almacén / Sucursal</th>
            <th className="px-4 py-3 text-center">Cant.</th>
            <th className="px-4 py-3 text-center">Stock Ant. → Nvo</th>
            <th className="px-4 py-3">Motivo / Referencia</th>
            <th className="px-4 py-3">Responsable</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {movimientos.map((m) => (
            <tr
              key={m.id_movimiento}
              className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                {formatDateTime(m.fecha_movimiento)}
              </td>
              <td className="px-4 py-3">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {m.nombre_producto}
                </p>
                {m.codigo_barras && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {m.codigo_barras}
                  </p>
                )}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getBadgeClass(m.tipo_movimiento)}`}
                >
                  {m.tipo_movimiento}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                <p className="font-medium">
                  {m.nombre_almacen || m.nombre_sucursal}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {m.nombre_sucursal}
                </p>
                {m.nombre_almacen_destino && (
                  <p className="text-xs text-blue-600 dark:text-blue-400">
                    ↔ {m.nombre_almacen_destino}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-center font-bold text-slate-900 dark:text-slate-100">
                {m.cantidad}
              </td>
              <td className="px-4 py-3 text-center whitespace-nowrap text-slate-700 dark:text-slate-300">
                <span className="text-slate-500">{m.stock_anterior}</span> →{' '}
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {m.stock_nuevo}
                </span>
              </td>
              <td className="max-w-xs px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                <p>{m.motivo}</p>
                {m.referencia && (
                  <p className="mt-0.5 font-semibold text-slate-500">
                    Ref: {m.referencia}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                {m.nombre_usuario}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
