import { Pencil, Trash2 } from 'lucide-react';
import type { InventarioItem } from '@/features/inventario/types/inventario.types';

interface InventarioTableProps {
  inventarios: InventarioItem[];
  currentPage: number;
  hasSearch: boolean;
  onEdit: (item: InventarioItem) => void;
  onDelete: (item: InventarioItem) => void;
}

function getStockBadgeClass(cantidad: number): string {
  if (cantidad <= 0) {
    return 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300';
  }
  if (cantidad <= 5) {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300';
  }
  return 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300';
}

export function InventarioTable({
  inventarios,
  currentPage,
  hasSearch,
  onEdit,
  onDelete,
}: InventarioTableProps) {
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-16 px-5 py-3">#</th>
            <th className="px-5 py-3">Producto</th>
            <th className="px-5 py-3">Sucursal</th>
            <th className="w-32 px-5 py-3 text-center">Stock</th>
            <th className="w-36 px-5 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {inventarios.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron registros para tu búsqueda.'
                  : 'No hay registros de inventario.'}
              </td>
            </tr>
          ) : (
            inventarios.map((inv, index) => (
              <tr
                key={inv.id_inventario}
                className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="px-5 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                  {startNumber + index}
                </td>
                <td className="px-5 py-3.5 font-semibold text-slate-800 dark:text-slate-100">
                  {inv.nombre_producto}
                </td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  {inv.nombre_sucursal}
                </td>
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={`inline-flex min-w-[2.5rem] justify-center rounded-full px-2.5 py-0.5 text-xs font-bold ${getStockBadgeClass(inv.cantidad)}`}
                  >
                    {inv.cantidad}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(inv)}
                      title="Editar stock"
                      className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(inv)}
                      title="Eliminar registro"
                      className="rounded-lg bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
