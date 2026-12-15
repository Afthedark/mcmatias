import { useState } from 'react';
import { Plus, Search, Store, X } from 'lucide-react';
import { SucursalFormModal } from '@/features/sucursales/components/SucursalFormModal';
import { SucursalesTable } from '@/features/sucursales/components/SucursalesTable';
import { useSucursales } from '@/features/sucursales/hooks/useSucursales';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function SucursalesPage() {
  const {
    sucursales,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    desactivarSucursal,
    reactivarSucursal,
  } = useSucursales();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSucursal, setEditingSucursal] = useState<Sucursal | null>(null);

  const openCreateModal = () => {
    setEditingSucursal(null);
    setModalOpen(true);
  };

  const openEditModal = (sucursal: Sucursal) => {
    setEditingSucursal(sucursal);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Store className="h-6 w-6 text-rose-600" />
            Gestión de Sucursales
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Administra los puntos de venta, direcciones y teléfonos de contacto
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nueva Sucursal
        </button>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar */}
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="relative sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar sucursal por nombre, dirección o celular..."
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

        {/* Table / Loader */}
        {loading ? (
          <Loader message="Cargando sucursales..." />
        ) : (
          <SucursalesTable
            sucursales={sucursales}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim())}
            onEdit={openEditModal}
            onDesactivar={(s) => void desactivarSucursal(s)}
            onReactivar={(s) => void reactivarSucursal(s)}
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
      <SucursalFormModal
        isOpen={modalOpen}
        editingSucursal={editingSucursal}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </div>
  );
}
