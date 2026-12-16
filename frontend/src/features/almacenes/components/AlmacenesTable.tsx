import { Edit2, Power, RotateCcw } from 'lucide-react';
import type { Almacen } from '@/features/almacenes/types/almacen.types';

interface AlmacenesTableProps {
  almacenes: Almacen[];
  currentPage: number;
  hasSearch: boolean;
  onEdit: (almacen: Almacen) => void;
  onDesactivar: (almacen: Almacen) => void;
  onReactivar: (almacen: Almacen) => void;
}

export function AlmacenesTable({
  almacenes,
  currentPage,
  hasSearch,
  onEdit,
  onDesactivar,
  onReactivar,
}: AlmacenesTableProps) {
  if (almacenes.length === 0) {
    return (
      <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {hasSearch
          ? 'No se encontraron almacenes con esa búsqueda.'
          : 'No hay almacenes registrados.'}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Nombre del Almacén</th>
            <th className="px-4 py-3">Sucursal</th>
            <th className="px-4 py-3">Ubicación</th>
            <th className="px-4 py-3">Tipo</th>
            <th className="px-4 py-3">Estado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {almacenes.map((alm, idx) => {
            const rowNum = (currentPage - 1) * 10 + idx + 1;
            return (
              <tr
                key={alm.id_almacen}
                className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 text-slate-500">{rowNum}</td>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                  {alm.nombre}
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                  {alm.nombre_sucursal}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                  {alm.ubicacion || '-'}
                </td>
                <td className="px-4 py-3">
                  {alm.es_principal ? (
                    <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
                      Principal
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Secundario
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      alm.activo
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
                    ].join(' ')}
                  >
                    {alm.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(alm)}
                      title="Editar"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>

                    {alm.activo ? (
                      !alm.es_principal && (
                        <button
                          type="button"
                          onClick={() => onDesactivar(alm)}
                          title="Desactivar"
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => onReactivar(alm)}
                        title="Reactivar"
                        className="rounded-lg border border-emerald-200 p-1.5 text-emerald-600 transition hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
