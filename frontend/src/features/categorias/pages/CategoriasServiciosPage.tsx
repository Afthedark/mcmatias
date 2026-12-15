import { useState } from 'react';
import { BookmarkCheck, Plus, Search, X } from 'lucide-react';
import { CategoriaFormModal } from '@/features/categorias/components/CategoriaFormModal';
import { CategoriasTable } from '@/features/categorias/components/CategoriasTable';
import { useCategorias } from '@/features/categorias/hooks/useCategorias';
import type { Categoria } from '@/features/categorias/types/categoria.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function CategoriasServiciosPage() {
  const {
    categorias,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    incluirInactivas,
    setCurrentPage,
    setSearchInput,
    setIncluirInactivas,
    reload,
    desactivarCategoria,
    reactivarCategoria,
  } = useCategorias('servicio');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(
    null,
  );

  const openCreateModal = () => {
    setEditingCategoria(null);
    setModalOpen(true);
  };

  const openEditModal = (categoria: Categoria) => {
    setEditingCategoria(categoria);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <BookmarkCheck className="h-6 w-6 text-amber-500" />
            Categorías de Servicios Técnicos
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Administra los tipos de servicio y reparación disponibles en el taller
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nueva Categoría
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
              placeholder="Buscar categoría de servicio..."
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

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={incluirInactivas}
              onChange={(e) => setIncluirInactivas(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Mostrar inactivas</span>
          </label>
        </div>

        {/* Table / Loader */}
        {loading ? (
          <Loader message="Cargando categorías de servicios..." />
        ) : (
          <CategoriasTable
            categorias={categorias}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim())}
            onEdit={openEditModal}
            onDesactivar={(cat) => void desactivarCategoria(cat)}
            onReactivar={(cat) => void reactivarCategoria(cat)}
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
      <CategoriaFormModal
        isOpen={modalOpen}
        tipo="servicio"
        editingCategoria={editingCategoria}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </div>
  );
}
