import { BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { ServicioTecnicoItem } from '@/features/dashboard/types/dashboard.types';
import { canAccessRoute } from '@/shared/rbac/permissions';
import { formatDateTime } from '@/shared/utils/formatters';

interface LatestServicesTableProps {
  servicios: ServicioTecnicoItem[];
}

function getStatusBadgeClass(estado: string): string {
  switch (estado) {
    case 'En Reparación':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300';
    case 'Para Retirar':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300';
    case 'Entregado':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'Anulado':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function LatestServicesTable({ servicios }: LatestServicesTableProps) {
  const { user } = useAuth();
  const canViewReports = canAccessRoute(
    user?.numero_rol,
    '/reportes-servicios',
  );
  const latest = servicios.slice(0, 5);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
          Últimos Servicios Técnicos
        </h2>
        {canViewReports && (
          <Link
            to="/reportes-servicios"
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
              <th className="px-5 py-3">Nro. Servicio</th>
              <th className="px-5 py-3">Cliente</th>
              <th className="px-5 py-3">Dispositivo</th>
              <th className="px-5 py-3">Estado</th>
              <th className="px-5 py-3">Fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {latest.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  No hay servicios técnicos registrados.
                </td>
              </tr>
            ) : (
              latest.map((srv) => {
                const dispositivo = [
                  srv.marca_dispositivo,
                  srv.modelo_dispositivo,
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <tr
                    key={srv.id_servicio}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3 font-semibold text-slate-800 dark:text-slate-100">
                      {srv.numero_servicio || `#${srv.id_servicio}`}
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {srv.nombre_cliente || '-'}
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {dispositivo || '-'}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(srv.estado)}`}
                      >
                        {srv.estado}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                      {formatDateTime(srv.fecha_inicio)}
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
