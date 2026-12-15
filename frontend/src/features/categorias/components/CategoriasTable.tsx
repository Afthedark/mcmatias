import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { Categoria } from '@/features/categorias/types/categoria.types';

interface CategoriasTableProps {
  categorias: Categoria[];
  currentPage: number;
  hasSearch: boolean;
  onEdit: (categoria: Categoria) => void;
  onDesactivar: (categoria: Categoria) => void;
  onReactivar: (categoria: Categoria) => void;
}

export function CategoriasTable({
  categorias,
  currentPage,
  hasSearch,
  onEdit,
  onDesactivar,
  onReactivar,
}: CategoriasTableProps) {
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-16 px-5 py-3">#</th>
            <th className="px-5 py-3">Nombre</th>
            <th className="w-32 px-5 py-3 text-center">Estado</th>
            <th className="w-40 px-5 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {categorias.length === 0 ? (
            <tr>
              <td
                colSpan={4}
                className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron resultados para tu búsqueda.'
                  : 'No hay categorías registradas.'}
              </td>
            </tr>
          ) : (
            categorias.map((cat, index) => (
              <tr
                key={cat.id_categoria}
                className={[
                  'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                  !cat.activo ? 'bg-slate-50/70 opacity-70 dark:bg-slate-900/50' : '',
                ].join(' ')}
              >
                <td className="px-5 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                  {startNumber + index}
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={[
                      'font-semibold text-slate-800 dark:text-slate-100',
                      !cat.activo ? 'line-through' : '',
                    ].join(' ')}
                  >
                    {cat.nombre_categoria}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={
                      cat.activo
                        ? 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }
                  >
                    {cat.activo ? 'Activa' : 'Inactiva'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  {cat.activo ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(cat)}
                        title="Editar categoría"
                        className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDesactivar(cat)}
                        title="Desactivar categoría"
                        className="rounded-lg bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReactivar(cat)}
                      title="Reactivar categoría"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reactivar
                    </button>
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
