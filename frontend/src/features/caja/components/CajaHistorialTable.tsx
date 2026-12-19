import type { CajaInicio } from '@/features/caja/types/caja.types';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface CajaHistorialTableProps {
  cajas: CajaInicio[];
  currentPage: number;
  hasSearch: boolean;
}

function renderDiferenciaBadge(diferenciaRaw: string | number | null) {
  if (diferenciaRaw === null || diferenciaRaw === undefined) return '-';
  const diff = Number(diferenciaRaw);
  if (Number.isNaN(diff)) return '-';

  if (Math.abs(diff) < 0.01) {
    return (
      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
        Cuadra (Bs 0.00)
      </span>
    );
  }
  if (diff > 0) {
    return (
      <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
        +{formatCurrency(diff)}
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">
      -{formatCurrency(Math.abs(diff))}
    </span>
  );
}

export function CajaHistorialTable({
  cajas,
  currentPage,
  hasSearch,
}: CajaHistorialTableProps) {
  if (cajas.length === 0) {
    return (
      <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {hasSearch
          ? 'No se encontraron registros de caja con esa búsqueda.'
          : 'Aún no hay aperturas de caja registradas.'}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Apertura</th>
            <th className="px-4 py-3">Sucursal</th>
            <th className="px-4 py-3">Encargado</th>
            <th className="px-4 py-3 text-right">Inicial</th>
            <th className="px-4 py-3 text-right">Esperado (Efec.)</th>
            <th className="px-4 py-3 text-right">Físico Contado</th>
            <th className="px-4 py-3">Diferencia</th>
            <th className="px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {cajas.map((caja, idx) => {
            const rowNumber = (currentPage - 1) * 10 + idx + 1;
            const isAbierta = caja.estado === 'Abierta';
            return (
              <tr
                key={caja.id_caja}
                className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                  {rowNumber}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                  {formatDateTime(caja.hora_apertura)}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                  {caja.nombre_sucursal}
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                  {caja.nombre_usuario}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                  <div>{formatCurrency(caja.monto_inicial)}</div>
                  {(Number(caja.monto_inicial_qr || 0) > 0 ||
                    Number(caja.monto_inicial_transferencia || 0) > 0) && (
                    <div className="mt-0.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                      {Number(caja.monto_inicial_qr || 0) > 0 && (
                        <span>QR: {formatCurrency(caja.monto_inicial_qr || 0)}</span>
                      )}
                      {Number(caja.monto_inicial_qr || 0) > 0 &&
                        Number(caja.monto_inicial_transferencia || 0) > 0 && (
                          <span> • </span>
                        )}
                      {Number(caja.monto_inicial_transferencia || 0) > 0 && (
                        <span>
                          Transf: {formatCurrency(caja.monto_inicial_transferencia || 0)}
                        </span>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                  {caja.monto_esperado !== null &&
                  caja.monto_esperado !== undefined
                    ? formatCurrency(caja.monto_esperado)
                    : '-'}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                  {caja.monto_cierre !== null && caja.monto_cierre !== undefined
                    ? formatCurrency(caja.monto_cierre)
                    : '-'}
                </td>
                <td className="px-4 py-3">
                  {renderDiferenciaBadge(caja.diferencia)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      isAbierta
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                    ].join(' ')}
                  >
                    {caja.estado}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
