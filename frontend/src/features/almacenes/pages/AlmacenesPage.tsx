import { useState } from 'react';
import {
  ArrowLeftRight,
  PackagePlus,
  Plus,
  Search,
  Sliders,
  Warehouse,
  X,
} from 'lucide-react';
import { AlmacenFormModal } from '@/features/almacenes/components/AlmacenFormModal';
import { AlmacenesTable } from '@/features/almacenes/components/AlmacenesTable';
import { useAlmacenes } from '@/features/almacenes/hooks/useAlmacenes';
import type { Almacen } from '@/features/almacenes/types/almacen.types';
import { MovimientoFormModal } from '@/features/reportes_inventario/components/MovimientoFormModal';
import type { OperacionInventarioModo } from '@/features/reportes_inventario/types/movimientos.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function AlmacenesPage() {
  const {
    isSuperAdmin,
    userSucursalId,
    almacenes,
    sucursales,
    sucursalFiltro,
    setSucursalFiltro,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    desactivarAlmacen,
    reactivarAlmacen,
  } = useAlmacenes();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAlmacen, setEditingAlmacen] = useState<Almacen | null>(null);
  const [operacionMode, setOperacionMode] =
    useState<OperacionInventarioModo | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Warehouse className="h-6 w-6 text-blue-600" />
            Almacenes por Sucursal
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Administración de almacenes internos dentro de cada sucursal
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOperacionMode('ingreso')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <PackagePlus className="h-4 w-4" />
            Registrar Ingreso
          </button>

          <button
            type="button"
            onClick={() => setOperacionMode('transferencia')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
          >
            <ArrowLeftRight className="h-4 w-4" />
            Cambio de Almacén
          </button>

          <button
            type="button"
            onClick={() => setOperacionMode('ajuste')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-700"
          >
            <Sliders className="h-4 w-4" />
            Ajuste de Inventario
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingAlmacen(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nuevo Almacén
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar almacén o ubicación..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {isSuperAdmin && (
            <select
              value={sucursalFiltro}
              onChange={(e) => setSucursalFiltro(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">Todas las Sucursales</option>
              {sucursales.map((s) => (
                <option key={s.id_sucursal} value={s.id_sucursal}>
                  {s.nombre}
                </option>
              ))}
            </select>
          )}
        </div>

        {loading ? (
          <Loader message="Cargando almacenes..." />
        ) : (
          <AlmacenesTable
            almacenes={almacenes}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim() || sucursalFiltro)}
            onEdit={(alm) => {
              setEditingAlmacen(alm);
              setModalOpen(true);
            }}
            onDesactivar={(alm) => void desactivarAlmacen(alm)}
            onReactivar={(alm) => void reactivarAlmacen(alm)}
          />
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setCurrentPage}
          disabled={loading}
        />
      </div>

      <AlmacenFormModal
        isOpen={modalOpen}
        editingAlmacen={editingAlmacen}
        isSuperAdmin={isSuperAdmin}
        userSucursalId={userSucursalId}
        sucursales={sucursales}
        onClose={() => setModalOpen(false)}
        onSaved={() => void reload()}
      />

      <MovimientoFormModal
        mode={operacionMode}
        isSuperAdmin={isSuperAdmin}
        userSucursalId={userSucursalId}
        sucursales={sucursales}
        almacenes={almacenes}
        onClose={() => setOperacionMode(null)}
        onSaved={() => void reload()}
      />
    </div>
  );
}
