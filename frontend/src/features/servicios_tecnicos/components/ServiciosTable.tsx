import {
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  Printer,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { ServicioTecnico } from '@/features/servicios_tecnicos/types/servicio.types';
import { canPerformAction, ROLES } from '@/shared/rbac/permissions';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface ServiciosTableProps {
  servicios: ServicioTecnico[];
  currentPage: number;
  hasSearch: boolean;
  onViewDetail: (servicio: ServicioTecnico) => void;
  onPrint: (servicio: ServicioTecnico) => void;
  onEdit: (servicio: ServicioTecnico) => void;
  onAnular: (servicio: ServicioTecnico) => void;
}

export function TipoPagoServicioBadge({ tipoPago }: { tipoPago?: string }) {
  const value = tipoPago || 'Efectivo';
  if (value === 'QR') {
    return (
      <span className="inline-flex rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-semibold text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300">
        QR
      </span>
    );
  }
  if (value === 'Mixto') {
    return (
      <span className="inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-800 dark:bg-violet-500/15 dark:text-violet-300">
        Mixto
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
      Efectivo
    </span>
  );
}

export function EstadoServicioBadge({ estado }: { estado: string }) {
  switch (estado) {
    case 'En Reparación':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
          <Wrench className="h-3 w-3" />
          En Reparación
        </span>
      );
    case 'Para Retirar':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
          <Clock className="h-3 w-3" />
          Para Retirar
        </span>
      );
    case 'Entregado':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          Entregado
        </span>
      );
    case 'Anulado':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">
          <XCircle className="h-3 w-3" />
          Anulado
        </span>
      );
    default:
      return (
        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {estado}
        </span>
      );
  }
}

export function ServiciosTable({
  servicios,
  currentPage,
  hasSearch,
  onViewDetail,
  onPrint,
  onEdit,
  onAnular,
}: ServiciosTableProps) {
  const { user } = useAuth();
  const canAnular = canPerformAction(user?.numero_rol, 'anular_servicios');
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-12 px-4 py-3">#</th>
            <th className="px-4 py-3">N°</th>
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3">Equipo</th>
            <th className="px-4 py-3">Categoría</th>
            <th className="px-4 py-3">Técnico</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3 text-right">Costo</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {servicios.length === 0 ? (
            <tr>
              <td
                colSpan={10}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron servicios para tu búsqueda.'
                  : 'No hay servicios técnicos registrados.'}
              </td>
            </tr>
          ) : (
            servicios.map((srv, index) => {
              const esAnulado = srv.estado === 'Anulado';
              const strike = esAnulado ? 'line-through opacity-60' : '';
              const puedeEditar =
                user?.numero_rol !== ROLES.TECNICO ||
                srv.id_tecnico_asignado === user?.id_usuario;
              const equipo =
                [srv.marca_dispositivo, srv.modelo_dispositivo]
                  .filter(Boolean)
                  .join(' ') || '-';

              return (
                <tr
                  key={srv.id_servicio}
                  className={[
                    'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                    esAnulado ? 'bg-slate-50/70 dark:bg-slate-900/50' : '',
                  ].join(' ')}
                >
                  <td className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                    {startNumber + index}
                  </td>
                  <td className={`px-4 py-3 font-bold text-slate-800 dark:text-slate-100 ${strike}`}>
                    {srv.numero_servicio || `#${srv.id_servicio}`}
                  </td>
                  <td className={`max-w-[160px] truncate px-4 py-3 text-slate-700 dark:text-slate-300 ${strike}`}>
                    {srv.nombre_cliente || 'Sin cliente'}
                  </td>
                  <td
                    title={equipo}
                    className={`max-w-[140px] truncate px-4 py-3 text-slate-600 dark:text-slate-300 ${strike}`}
                  >
                    {equipo}
                  </td>
                  <td className={`max-w-[120px] truncate px-4 py-3 text-slate-500 dark:text-slate-400 ${strike}`}>
                    {srv.nombre_categoria || '-'}
                  </td>
                  <td className={`max-w-[120px] truncate px-4 py-3 text-slate-600 dark:text-slate-300 ${strike}`}>
                    {srv.nombre_tecnico_asignado || (
                      <span className="text-xs text-slate-400">Sin asignar</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <EstadoServicioBadge estado={srv.estado} />
                  </td>
                  <td className={`px-4 py-3 text-xs text-slate-500 dark:text-slate-400 ${strike}`}>
                    {formatDateTime(srv.fecha_inicio)}
                  </td>
                  <td className={`px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100 ${strike}`}>
                    <div>{formatCurrency(srv.costo_estimado || 0)}</div>
                    <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Util: {formatCurrency(srv.utilidad ?? Number(srv.costo_estimado || 0) - Number(srv.costo_repuesto || 0))}
                    </div>
                    <div className="mt-0.5">
                      <TipoPagoServicioBadge tipoPago={srv.tipo_pago} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewDetail(srv)}
                        title="Ver detalle"
                        className="rounded-lg bg-sky-50 p-1.5 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPrint(srv)}
                        title="Imprimir orden"
                        className="rounded-lg bg-blue-50 p-1.5 text-blue-700 transition hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      {!esAnulado && puedeEditar && (
                        <button
                          type="button"
                          onClick={() => onEdit(srv)}
                          title="Editar servicio"
                          className="rounded-lg bg-amber-50 p-1.5 text-amber-700 transition hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {!esAnulado && canAnular && (
                        <button
                          type="button"
                          onClick={() => onAnular(srv)}
                          title="Anular servicio"
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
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
