import { useMemo, useState } from 'react';
import { Package, Search } from 'lucide-react';
import type { DetalleServicioReporte } from '@/features/reportes_servicios/types/reporteServicios.types';
import { formatCurrency } from '@/shared/utils/formatters';

interface ReporteServiciosTablaProps {
  servicios: DetalleServicioReporte[];
}

export function ReporteServiciosTabla({ servicios }: ReporteServiciosTablaProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return servicios;
    return servicios.filter((srv) => {
      const matchTicket = srv.numero_servicio.toLowerCase().includes(q);
      const matchCliente = srv.cliente.toLowerCase().includes(q);
      const matchEquipo = srv.dispositivo.toLowerCase().includes(q);
      const matchInsumo = srv.insumos?.some((ins) =>
        ins.nombre.toLowerCase().includes(q),
      );
      return matchTicket || matchCliente || matchEquipo || matchInsumo;
    });
  }, [servicios, search]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, srv) => {
        if (srv.estado === 'Anulado') return acc;
        acc.repuesto += Number(srv.costo_repuesto || 0);
        acc.cobro += Number(srv.costo_estimado || 0);
        acc.utilidad += Number(srv.utilidad || 0);
        return acc;
      },
      { repuesto: 0, cobro: 0, utilidad: 0 },
    );
  }, [filtered]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
            <Package className="h-4 w-4 text-blue-600" />
            Detalle de Servicios Técnicos e Insumos ({filtered.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Los servicios anulados se resaltan en rojo y no se incluyen en los totales activos.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar ticket, cliente, equipo o insumo..."
            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No hay servicios técnicos registrados para el período o búsqueda seleccionada.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 font-semibold">Ticket / Fecha</th>
                <th className="px-4 py-3 font-semibold">Cliente / Equipo</th>
                <th className="px-4 py-3 font-semibold">Insumos / Repuestos</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 text-right font-semibold">Repuesto</th>
                <th className="px-4 py-3 text-right font-semibold">Cobro</th>
                <th className="px-4 py-3 text-right font-semibold">Utilidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((srv) => {
                const isAnulado = srv.estado === 'Anulado';
                const utilVal = Number(srv.utilidad || 0);
                return (
                  <tr
                    key={srv.id_servicio}
                    className={
                      isAnulado
                        ? 'bg-rose-50/80 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {srv.numero_servicio}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {srv.fecha_inicio}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {srv.cliente}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {srv.dispositivo}
                      </div>
                    </td>
                    <td className="min-w-[220px] px-4 py-3 align-top">
                      {srv.insumos && srv.insumos.length > 0 ? (
                        <ul className="space-y-1 text-xs">
                          {srv.insumos.map((ins, idx) => (
                            <li
                              key={ins.id_insumo ?? idx}
                              className="flex items-center justify-between gap-2 rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800"
                            >
                              <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                                {ins.nombre}
                              </span>
                              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                                {formatCurrency(ins.costo)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          Sin insumos registrados
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <span
                        className={[
                          'inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium',
                          isAnulado
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                            : srv.estado === 'Entregado'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : srv.estado === 'Para Retirar'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
                        ].join(' ')}
                      >
                        {srv.estado}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right align-top text-slate-700 dark:text-slate-300">
                      {formatCurrency(srv.costo_repuesto)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right align-top font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(srv.costo_estimado)}
                    </td>
                    <td
                      className={[
                        'whitespace-nowrap px-4 py-3 text-right align-top font-semibold',
                        isAnulado
                          ? 'text-rose-700 line-through dark:text-rose-300'
                          : utilVal >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400',
                      ].join(' ')}
                    >
                      {formatCurrency(utilVal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">
              <tr>
                <td colSpan={4} className="px-4 py-3 text-right text-xs uppercase tracking-wide">
                  Totales (Solo Servicios Activos):
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {formatCurrency(totals.repuesto)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {formatCurrency(totals.cobro)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(totals.utilidad)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
