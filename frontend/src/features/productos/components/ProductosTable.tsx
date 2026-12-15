import { useState } from 'react';
import { Package, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { Producto } from '@/features/productos/types/producto.types';
import { formatCurrency, resolveMediaUrl } from '@/shared/utils/formatters';

interface ProductosTableProps {
  productos: Producto[];
  currentPage: number;
  onEdit: (producto: Producto) => void;
  onDelete: (producto: Producto) => void;
  onReactivar: (producto: Producto) => void;
}

function getStockBadgeClass(stock: number): string {
  if (stock <= 0) {
    return 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300';
  }
  if (stock <= 5) {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300';
  }
  return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';
}

function ProductThumbnail({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);

  if (!resolved || failed) {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
        <Package className="h-4 w-4" />
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-10 w-10 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
    />
  );
}

export function ProductosTable({
  productos,
  currentPage,
  onEdit,
  onDelete,
  onReactivar,
}: ProductosTableProps) {
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-12 px-4 py-3">#</th>
            <th className="w-16 px-4 py-3">Foto</th>
            <th className="px-4 py-3">Nombre</th>
            <th className="px-4 py-3">Categoría</th>
            <th className="px-4 py-3">Código</th>
            <th className="px-4 py-3 text-right">Costo</th>
            <th className="px-4 py-3 text-right">Venta</th>
            <th className="px-4 py-3 text-center">Stock</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {productos.length === 0 ? (
            <tr>
              <td
                colSpan={10}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                No se encontraron productos.
              </td>
            </tr>
          ) : (
            productos.map((producto, index) => (
              <tr
                key={producto.id_producto}
                className={[
                  'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                  !producto.activo ? 'bg-slate-50/70 opacity-70 dark:bg-slate-900/50' : '',
                ].join(' ')}
              >
                <td className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                  {startNumber + index}
                </td>
                <td className="px-4 py-3">
                  <ProductThumbnail
                    src={producto.foto_producto}
                    alt={producto.nombre_producto}
                  />
                </td>
                <td className="max-w-[240px] px-4 py-3">
                  <p
                    title={producto.nombre_producto}
                    className={[
                      'truncate font-semibold text-slate-800 dark:text-slate-100',
                      !producto.activo ? 'line-through' : '',
                    ].join(' ')}
                  >
                    {producto.nombre_producto}
                  </p>
                  {producto.descripcion && (
                    <p
                      title={producto.descripcion}
                      className="truncate text-xs text-slate-500 dark:text-slate-400"
                    >
                      {producto.descripcion}
                    </p>
                  )}
                </td>
                <td className="max-w-[150px] truncate px-4 py-3 text-slate-600 dark:text-slate-300">
                  {producto.nombre_categoria || '-'}
                </td>
                <td className="max-w-[130px] truncate px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {producto.codigo_barras || '-'}
                </td>
                <td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">
                  {formatCurrency(producto.precio_compra || 0)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(producto.precio)}
                </td>
                <td className="px-4 py-3 text-center">
                  {producto.stock_ilimitado ? (
                    <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300">
                      ∞ Ilimitado
                    </span>
                  ) : (
                    <span
                      className={`inline-flex min-w-[2.25rem] justify-center rounded-full px-2.5 py-0.5 text-xs font-bold ${getStockBadgeClass(producto.stock_sucursal)}`}
                    >
                      {producto.stock_sucursal}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={
                      producto.activo
                        ? 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }
                  >
                    {producto.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {producto.activo ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(producto)}
                        title="Editar producto"
                        className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(producto)}
                        title="Eliminar producto"
                        className="rounded-lg bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReactivar(producto)}
                      title="Reactivar producto"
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
