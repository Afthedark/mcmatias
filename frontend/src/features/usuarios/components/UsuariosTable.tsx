import { Pencil, UserCheck, UserX } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import type {
  RolItem,
  SucursalRef,
  Usuario,
} from '@/features/usuarios/types/usuario.types';
import { ROLES } from '@/shared/rbac/permissions';

interface UsuariosTableProps {
  usuarios: Usuario[];
  roles: RolItem[];
  sucursales: SucursalRef[];
  currentPage: number;
  hasSearch: boolean;
  onEdit: (usuario: Usuario) => void;
  onDesactivar: (usuario: Usuario) => void;
  onReactivar: (usuario: Usuario) => void;
}

function getRolBadgeClass(numeroRol: number): string {
  switch (numeroRol) {
    case ROLES.SUPER_ADMIN:
      return 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300';
    case ROLES.ADMIN:
      return 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300';
    case ROLES.TECNICO:
      return 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300';
    case ROLES.CAJERO:
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';
    case ROLES.TECNICO_CAJERO:
      return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function UsuariosTable({
  usuarios,
  roles,
  sucursales,
  currentPage,
  hasSearch,
  onEdit,
  onDesactivar,
  onReactivar,
}: UsuariosTableProps) {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.numero_rol === ROLES.SUPER_ADMIN;

  // Ocultar Super Administradores si el usuario actual no es Super Admin
  const visibleUsers = isSuperAdmin
    ? usuarios
    : usuarios.filter((u) => u.numero_rol !== ROLES.SUPER_ADMIN);

  const startNumber = (currentPage - 1) * 10 + 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="w-12 px-4 py-3">#</th>
            <th className="px-4 py-3">Nombre</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Rol</th>
            <th className="px-4 py-3">Sucursal</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {visibleUsers.length === 0 ? (
            <tr>
              <td
                colSpan={7}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {hasSearch
                  ? 'No se encontraron usuarios para tu búsqueda.'
                  : 'No hay usuarios registrados.'}
              </td>
            </tr>
          ) : (
            visibleUsers.map((usuario, index) => {
              const rol = roles.find((r) => r.id_rol === usuario.id_rol);
              const sucursal = sucursales.find(
                (s) => s.id_sucursal === usuario.id_sucursal,
              );
              const isSelf = currentUser?.id_usuario === usuario.id_usuario;

              return (
                <tr
                  key={usuario.id_usuario}
                  className={[
                    'transition hover:bg-slate-50 dark:hover:bg-slate-800/40',
                    !usuario.activo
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
                        !usuario.activo ? 'line-through' : '',
                      ].join(' ')}
                    >
                      {usuario.nombre_apellido}
                    </span>
                    {isSelf && (
                      <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                        Tú
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {usuario.correo_electronico}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getRolBadgeClass(usuario.numero_rol)}`}
                    >
                      {rol?.nombre_rol || 'N/A'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {sucursal?.nombre || 'N/A'}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={
                        usuario.activo
                          ? 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                      }
                    >
                      {usuario.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {usuario.activo ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(usuario)}
                          title="Editar usuario"
                          className="rounded-lg bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => onDesactivar(usuario)}
                            title="Desactivar usuario"
                            className="rounded-lg bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                          >
                            <UserX className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onReactivar(usuario)}
                        title="Reactivar usuario"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Reactivar
                      </button>
                    )}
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
