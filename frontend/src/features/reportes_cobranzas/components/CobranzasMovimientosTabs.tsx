import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Ban } from 'lucide-react';
import type {
  MovimientoCobranza,
  MovimientoEgreso,
} from '@/features/reportes_cobranzas/types/cobranzas.types';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface CobranzasMovimientosTabsProps {
  cobranzas: MovimientoCobranza[];
  egresos: MovimientoEgreso[];
  onAnularEgreso: (egreso: MovimientoEgreso) => void;
}

export function CobranzasMovimientosTabs({
  cobranzas,
  egresos,
  onAnularEgreso,
}: CobranzasMovimientosTabsProps) {
  const [tab, setTab] = useState<'cobranzas' | 'egresos'>('cobranzas');

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 px-4 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('cobranzas')}
          className={[
            'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition',
            tab === 'cobranzas'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400',
          ].join(' ')}
        >
          <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
          Cobranzas ({cobranzas.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('egresos')}
          className={[
            'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition',
            tab === 'egresos'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400',
          ].join(' ')}
        >
          <ArrowUpRight className="h-4 w-4 text-rose-500" />
          Egresos de Caja ({egresos.length})
        </button>
      </div>

      {tab === 'cobranzas' ? (
        cobranzas.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No hay cobranzas registradas en este periodo.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Documento</th>
                  <th className="px-4 py-3">Sucursal</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Método</th>
                  <th className="px-4 py-3 text-right">Efectivo</th>
                  <th className="px-4 py-3 text-right">QR</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {cobranzas.map((c) => (
                  <tr
                    key={c.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {formatDateTime(c.fecha)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={[
                          'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          c.tipo === 'Venta'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
                        ].join(' ')}
                      >
                        {c.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {c.documento}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {c.sucursal}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {c.cliente}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {c.tipo_pago}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {formatCurrency(c.monto_efectivo)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {formatCurrency(c.monto_qr)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(c.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : egresos.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No hay egresos registrados en este periodo.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Concepto / Categoría</th>
                <th className="px-4 py-3">Nota</th>
                <th className="px-4 py-3">Comprobante</th>
                <th className="px-4 py-3">Sucursal</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3 text-right">Monto</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {egresos.map((e) => (
                <tr
                  key={e.id_egreso}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                    {formatDateTime(e.fecha)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {e.concepto}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {e.categoria}
                    </p>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {e.nota}
                    {e.estado === 'Anulado' && e.motivo_anulacion && (
                      <p className="mt-1 text-rose-600 dark:text-rose-400">
                        Anulado: {e.motivo_anulacion}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {e.numero_comprobante || '-'}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {e.sucursal}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {e.metodo_pago}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    {e.usuario}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400">
                    {formatCurrency(e.monto)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        e.estado === 'Activo'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
                      ].join(' ')}
                    >
                      {e.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {e.estado === 'Activo' && (
                      <button
                        type="button"
                        onClick={() => onAnularEgreso(e)}
                        title="Anular egreso"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Anular
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
