import { Eye, Printer, XCircle } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { Venta } from '@/features/ventas/types/venta.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface VentasTableProps {
  ventas: Venta[];
  currentPage: number;
  hasSearch: boolean;
  onViewDetail: (venta: Venta) => void;
  onPrint: (venta: Venta) => void;
  onAnular: (venta: Venta) => void;
}

export function VentasTable({
  ventas,
  currentPage,
  hasSearch,
  onViewDetail,
  onPrint,
  onAnular,
}: VentasTableProps) {
  const { user } = useAuth();
  const canAnular = canPerformAction(user?.numero_rol, 'anular_ventas');
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-14 px-4 py-3">#</th>
            <th className="px-4 py-3">Nro. Boleta</th>
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3 text-center">Tipo Pago</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {ventas.length === 0 ? (
            <tr>
              <td
                colSpan={8}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron ventas para tu búsqueda.'
                  : 'No hay ventas registradas.'}
              </td>
            </tr>
          ) : (
            ventas.map((venta, index) => {
              const esAnulada = venta.estado === 'Anulada';
              const strike = esAnulada ? 'line-through opacity-60' : '';
              return (
                <tr
                  key={venta.id_venta}
                  className={[
                    'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                    esAnulada ? 'bg-slate-50/70 dark:bg-slate-900/50' : '',
                  ].join(' ')}
                >
                  <td className="px-4 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                    {startNumber + index}
                  </td>
                  <td className={`px-4 py-3.5 font-bold text-slate-800 dark:text-slate-100 ${strike}`}>
                    {venta.numero_boleta || `#${venta.id_venta}`}
                  </td>
                  <td className={`px-4 py-3.5 text-slate-700 dark:text-slate-300 ${strike}`}>
                    {venta.nombre_cliente || 'Sin cliente'}
                  </td>
                  <td className={`px-4 py-3.5 text-slate-500 dark:text-slate-400 ${strike}`}>
                    {formatDateTime(venta.fecha_venta)}
                  </td>
                  <td className={`px-4 py-3.5 text-right font-bold text-slate-900 dark:text-slate-100 ${strike}`}>
                    {formatCurrency(venta.total_venta)}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={
                        venta.tipo_pago === 'Efectivo'
                          ? 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : venta.tipo_pago === 'Mixto'
                            ? 'inline-flex rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-800 dark:bg-violet-500/15 dark:text-violet-300'
                            : 'inline-flex rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-semibold text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300'
                      }
                    >
                      {venta.tipo_pago}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={
                        esAnulada
                          ? 'inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-500/15 dark:text-blue-300'
                      }
                    >
                      {esAnulada ? 'Anulada' : 'Completada'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail(venta)}
                        title="Ver detalle"
                        className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPrint(venta)}
                        title="Imprimir boleta"
                        className="rounded-lg bg-blue-50 p-2 text-blue-700 transition hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      {!esAnulada && canAnular && (
                        <button
                          type="button"
                          onClick={() => onAnular(venta)}
                          title="Anular venta"
                          className="rounded-lg bg-amber-50 p-2 text-amber-700 transition hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
