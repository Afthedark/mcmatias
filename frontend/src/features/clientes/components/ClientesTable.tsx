import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import type { Cliente } from '@/features/clientes/types/cliente.types';
import { canPerformAction } from '@/shared/rbac/permissions';

interface ClientesTableProps {
  clientes: Cliente[];
  currentPage: number;
  hasSearch: boolean;
  onEdit: (cliente: Cliente) => void;
  onDelete: (cliente: Cliente) => void;
  onReactivar: (cliente: Cliente) => void;
}

export function ClientesTable({
  clientes,
  currentPage,
  hasSearch,
  onEdit,
  onDelete,
  onReactivar,
}: ClientesTableProps) {
  const { user } = useAuth();
  const canEditClientes = canPerformAction(user?.numero_rol, 'editar_clientes');
  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-12 px-4 py-3">#</th>
            <th className="px-4 py-3">Nombre</th>
            <th className="px-4 py-3">Cédula</th>
            <th className="px-4 py-3">Celular</th>
            <th className="px-4 py-3">Otro Celular</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {clientes.length === 0 ? (
            <tr>
              <td
                colSpan={8}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron clientes para tu búsqueda.'
                  : 'No hay clientes registrados.'}
              </td>
            </tr>
          ) : (
            clientes.map((cliente, index) => (
              <tr
                key={cliente.id_cliente}
                className={[
                  'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                  !cliente.activo
                    ? 'bg-slate-50/70 opacity-70 dark:bg-slate-900/50'
                    : '',
                ].join(' ')}
              >
                <td className="px-4 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                  {startNumber + index}
                </td>
                <td className="px-4 py-3.5">
                  <p
                    className={[
                      'font-semibold text-slate-800 dark:text-slate-100',
                      !cliente.activo ? 'line-through' : '',
                    ].join(' ')}
                  >
                    {cliente.nombre_apellido || 'N/A'}
                  </p>
                  {cliente.direccion && (
                    <p className="max-w-[220px] truncate text-xs text-slate-500 dark:text-slate-400">
                      {cliente.direccion}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  {cliente.cedula_identidad || '-'}
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  {cliente.celular || '-'}
                </td>
                <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                  {cliente.otro_numero_celular || '-'}
                </td>
                <td className="max-w-[180px] truncate px-4 py-3.5 text-slate-500 dark:text-slate-400">
                  {cliente.correo_electronico || '-'}
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span
                    className={
                      cliente.activo
                        ? 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }
                  >
                    {cliente.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  {canEditClientes &&
                    (cliente.activo ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(cliente)}
                          title="Editar cliente"
                          className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(cliente)}
                          title="Desactivar cliente"
                          className="rounded-lg bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onReactivar(cliente)}
                        title="Reactivar cliente"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reactivar
                      </button>
                    ))}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
