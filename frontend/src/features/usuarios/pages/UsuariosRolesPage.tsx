import { useState } from 'react';
import { Plus, Search, ShieldCheck, UserCog, Users, X } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { RolesReadOnlyPanel } from '@/features/usuarios/components/RolesReadOnlyPanel';
import { UsuarioFormModal } from '@/features/usuarios/components/UsuarioFormModal';
import { UsuariosTable } from '@/features/usuarios/components/UsuariosTable';
import { useUsuarios } from '@/features/usuarios/hooks/useUsuarios';
import type { Usuario } from '@/features/usuarios/types/usuario.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';
import { ROLES } from '@/shared/rbac/permissions';

type ActiveTab = 'usuarios' | 'roles';

export function UsuariosRolesPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.numero_rol === ROLES.SUPER_ADMIN;

  const {
    usuarios,
    roles,
    sucursales,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    desactivarUsuario,
    reactivarUsuario,
  } = useUsuarios();

  const [activeTab, setActiveTab] = useState<ActiveTab>('usuarios');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<Usuario | null>(null);

  // Temporalmente oculto desde frontend: el rol Técnico no debe mostrarse ni asignarse por el momento
  const visibleRoles = roles.filter((rol) => {
    if (rol.numero_rol === ROLES.TECNICO) return false;
    if (!isSuperAdmin && rol.numero_rol === ROLES.SUPER_ADMIN) return false;
    return true;
  });

  const openCreateModal = () => {
    setEditingUsuario(null);
    setModalOpen(true);
  };

  const openEditModal = (usuario: Usuario) => {
    setEditingUsuario(usuario);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <UserCog className="h-6 w-6 text-blue-600" />
            Usuarios y Roles
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Administración de cuentas de usuario y consulta de los roles fijos
            del sistema
          </p>
        </div>

        {activeTab === 'usuarios' && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nuevo Usuario
          </button>
        )}
      </div>

      {/* Main Card with Tabs */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Tabs Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 pt-3 dark:border-slate-800">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('usuarios')}
              className={[
                'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition',
                activeTab === 'usuarios'
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
              ].join(' ')}
            >
              <Users className="h-4 w-4" />
              Usuarios ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roles')}
              className={[
                'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition',
                activeTab === 'roles'
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
              ].join(' ')}
            >
              <ShieldCheck className="h-4 w-4" />
              Roles del Sistema ({visibleRoles.length})
            </button>
          </div>
        </div>

        {activeTab === 'usuarios' ? (
          <>
            {/* Search Toolbar */}
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="relative sm:max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Buscar usuario por nombre o email..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <Loader message="Cargando usuarios..." />
            ) : (
              <UsuariosTable
                usuarios={usuarios}
                roles={roles}
                sucursales={sucursales}
                currentPage={currentPage}
                hasSearch={Boolean(searchInput.trim())}
                onEdit={openEditModal}
                onDesactivar={(u) => void desactivarUsuario(u)}
                onReactivar={(u) => void reactivarUsuario(u)}
              />
            )}

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalCount={totalCount}
              onPageChange={setCurrentPage}
              disabled={loading}
            />
          </>
        ) : (
          <RolesReadOnlyPanel roles={visibleRoles} />
        )}
      </div>

      {/* Modal Crear / Editar Usuario */}
      <UsuarioFormModal
        isOpen={modalOpen}
        editingUsuario={editingUsuario}
        roles={roles}
        sucursales={sucursales}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </div>
  );
}
