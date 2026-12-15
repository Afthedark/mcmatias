import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';

interface SucursalesTableProps {
  sucursales: Sucursal[];
  currentPage: number;
  hasSearch: boolean;
  onEdit: (sucursal: Sucursal) => void;
  onDesactivar: (sucursal: Sucursal) => void;
  onReactivar: (sucursal: Sucursal) => void;
}

export function SucursalesTable({
  sucursales,
  currentPage,
  hasSearch,
  onEdit,
  onDesactivar,
  onReactivar,
}: SucursalesTableProps) {
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-12 px-4 py-3">#</th>
            <th className="px-4 py-3">Nombre</th>
            <th className="px-4 py-3">Dirección</th>
            <th className="px-4 py-3">Celular 1</th>
            <th className="px-4 py-3">Celular 2</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {sucursales.length === 0 ? (
            <tr>
              <td
                colSpan={7}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron sucursales para tu búsqueda.'
                  : 'No hay sucursales registradas.'}
              </td>
            </tr>
          ) : (
            sucursales.map((suc, index) => (
              <tr
                key={suc.id_sucursal}
                className={[
                  'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                  !suc.activo
                    ? 'bg-slate-50/70 opacity-70 dark:bg-slate-900/50'
                    : '',
                ].join(' ')}
              >
                <td className="px-4 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                  {startNumber + index}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={[
                      'font-semibold text-slate-800 dark:text-slate-100',
                      !suc.activo ? 'line-through' : '',
                    ].join(' ')}
                  >
                    {suc.nombre}
                  </span>
                </td>
                <td className="max-w-[260px] truncate px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  {suc.direccion || (
                    <span className="text-slate-400">Sin dirección</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  {suc.numero_cel1 || '-'}
                </td>
                <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                  {suc.numero_cel2 || '-'}
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span
                    className={
                      suc.activo
                        ? 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }
                  >
                    {suc.activo ? 'Activa' : 'Inactiva'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  {suc.activo ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(suc)}
                        title="Editar sucursal"
                        className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDesactivar(suc)}
                        title="Desactivar sucursal"
                        className="rounded-lg bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(suc)}
                        title="Editar sucursal"
                        className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReactivar(suc)}
                        title="Reactivar sucursal"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reactivar
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
