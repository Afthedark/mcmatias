import { useEffect, useState } from 'react';
import { Building2, Package, Plus, Search, X } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { productosApi } from '@/features/productos/api/productosApi';
import { ProductoFormModal } from '@/features/productos/components/ProductoFormModal';
import { ProductosTable } from '@/features/productos/components/ProductosTable';
import { useProductos } from '@/features/productos/hooks/useProductos';
import type {
  Producto,
  SucursalOption,
} from '@/features/productos/types/producto.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';
import { ROLES } from '@/shared/rbac/permissions';

export function ProductosPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.numero_rol === ROLES.SUPER_ADMIN;

  const [sucursales, setSucursales] = useState<SucursalOption[]>([]);
  const [selectedSucursalId, setSelectedSucursalId] = useState<number | null>(
    user?.id_sucursal ?? null,
  );

  useEffect(() => {
    if (!isSuperAdmin) return;
    void productosApi
      .listSucursales()
      .then(setSucursales)
      .catch(() => setSucursales([]));
  }, [isSuperAdmin]);

  const effectiveSucursalId = isSuperAdmin
    ? selectedSucursalId ?? user?.id_sucursal ?? null
    : user?.id_sucursal ?? null;

  const effectiveSucursalNombre = isSuperAdmin
    ? sucursales.find((s) => s.id_sucursal === effectiveSucursalId)?.nombre ||
      user?.nombre_sucursal ||
      'Sucursal actual'
    : user?.nombre_sucursal || 'Sucursal actual';

  const {
    productos,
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
    deleteProducto,
    reactivarProducto,
  } = useProductos(effectiveSucursalId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProducto, setEditingProducto] = useState<Producto | null>(null);

  const openCreateModal = () => {
    setEditingProducto(null);
    setModalOpen(true);
  };

  const openEditModal = (producto: Producto) => {
    setEditingProducto(producto);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Package className="h-6 w-6 text-amber-500" />
            Productos e Inventario
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Catálogo unificado con control de stock en tiempo real por sucursal
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Producto
        </button>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar: Búsqueda Backend + Sucursal + Toggle Inactivos */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por nombre, código o descripción..."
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

          <div className="flex flex-wrap items-center gap-3">
            {isSuperAdmin && sucursales.length > 0 ? (
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <select
                  value={effectiveSucursalId ?? ''}
                  onChange={(e) => {
                    setSelectedSucursalId(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Seleccionar sucursal"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {sucursales.map((s) => (
                    <option key={s.id_sucursal} value={s.id_sucursal}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>Stock de: {effectiveSucursalNombre}</span>
              </div>
            )}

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
        </div>

        {/* Table / Loader */}
        {loading ? (
          <Loader message="Cargando productos e inventario..." />
        ) : (
          <ProductosTable
            productos={productos}
            currentPage={currentPage}
            onEdit={openEditModal}
            onDelete={(p) => void deleteProducto(p)}
            onReactivar={(p) => void reactivarProducto(p)}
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
      <ProductoFormModal
        isOpen={modalOpen}
        editingProducto={editingProducto}
        sucursalId={effectiveSucursalId}
        sucursalNombre={effectiveSucursalNombre}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </div>
  );
}
