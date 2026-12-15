import { useState } from 'react';
import { Plus, Search, Users, X } from 'lucide-react';
import { ClienteFormModal } from '@/features/clientes/components/ClienteFormModal';
import { ClientesTable } from '@/features/clientes/components/ClientesTable';
import { useClientes } from '@/features/clientes/hooks/useClientes';
import type { Cliente } from '@/features/clientes/types/cliente.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function ClientesPage() {
  const {
    clientes,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    incluirInactivos,
    setCurrentPage,
    setSearchInput,
    setIncluirInactivos,
    reload,
    deleteCliente,
    reactivarCliente,
  } = useClientes();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);

  const openCreateModal = () => {
    setEditingCliente(null);
    setModalOpen(true);
  };

  const openEditModal = (cliente: Cliente) => {
    setEditingCliente(cliente);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Users className="h-6 w-6 text-blue-600" />
            Gestión de Clientes
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Base de datos global de clientes compartida entre sucursales
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por nombre, CI, celular o email..."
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

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={incluirInactivos}
              onChange={(e) => setIncluirInactivos(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Mostrar inactivos</span>
          </label>
        </div>

        {/* Table / Loader */}
        {loading ? (
          <Loader message="Cargando clientes..." />
        ) : (
          <ClientesTable
            clientes={clientes}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim())}
            onEdit={openEditModal}
            onDelete={(c) => void deleteCliente(c)}
            onReactivar={(c) => void reactivarCliente(c)}
          />
        )}

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setCurrentPage}
          disabled={loading}
        />
      </div>

      {/* Modal Crear / Editar */}
      <ClienteFormModal
        isOpen={modalOpen}
        editingCliente={editingCliente}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </div>
  );
}
