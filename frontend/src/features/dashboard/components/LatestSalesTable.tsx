import { BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { VentaItem } from '@/features/dashboard/types/dashboard.types';
import { canAccessRoute } from '@/shared/rbac/permissions';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface LatestSalesTableProps {
  ventas: VentaItem[];
}

export function LatestSalesTable({ ventas }: LatestSalesTableProps) {
  const { user } = useAuth();
  const canViewReports = canAccessRoute(user?.numero_rol, '/reportes-ventas');
  const latest = ventas.slice(0, 5);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
          Últimas Ventas
        </h2>
        {canViewReports && (
          <Link
            to="/reportes-ventas"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Ver gráficos y reportes
          </Link>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Nro. Boleta</th>
              <th className="px-5 py-3">Cliente</th>
              <th className="px-5 py-3">Fecha</th>
              <th className="px-5 py-3">Pago</th>
              <th className="px-5 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {latest.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  No hay ventas registradas todavía.
                </td>
              </tr>
            ) : (
              latest.map((venta) => {
                const anulada = venta.estado === 'Anulada';
                return (
                  <tr
                    key={venta.id_venta}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3 font-semibold text-slate-800 dark:text-slate-100">
                      <span className={anulada ? 'line-through opacity-60' : ''}>
                        {venta.numero_boleta || `#${venta.id_venta}`}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {venta.nombre_cliente || 'Cliente general'}
                    </td>
                    <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                      {formatDateTime(venta.fecha_venta)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {venta.tipo_pago}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(venta.total_venta)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
