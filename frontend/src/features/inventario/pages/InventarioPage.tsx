import { useEffect, useState } from 'react';
import { Boxes, Plus, Search, X } from 'lucide-react';
import { inventarioApi } from '@/features/inventario/api/inventarioApi';
import { InventarioFormModal } from '@/features/inventario/components/InventarioFormModal';
import { InventarioTable } from '@/features/inventario/components/InventarioTable';
import { useInventario } from '@/features/inventario/hooks/useInventario';
import type {
  InventarioItem,
  SucursalOption,
} from '@/features/inventario/types/inventario.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function InventarioPage() {
  const {
    inventarios,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    deleteInventario,
  } = useInventario();

  const [sucursales, setSucursales] = useState<SucursalOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventarioItem | null>(null);

  useEffect(() => {
    void inventarioApi
      .listSucursales()
      .then(setSucursales)
      .catch(() => setSucursales([]));
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEditModal = (item: InventarioItem) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Boxes className="h-6 w-6 text-cyan-600" />
            Control de Inventario
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Stock disponible por producto y sucursal
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Registro
        </button>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar: Búsqueda Backend */}
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="relative sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por producto (nombre o código)..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-10 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Table / Loader */}
        {loading ? (
          <Loader message="Cargando inventario..." />
        ) : (
          <InventarioTable
            inventarios={inventarios}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim())}
            onEdit={openEditModal}
            onDelete={(item) => void deleteInventario(item)}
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
      <InventarioFormModal
        isOpen={modalOpen}
        editingItem={editingItem}
        sucursales={sucursales}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </div>
  );
}
