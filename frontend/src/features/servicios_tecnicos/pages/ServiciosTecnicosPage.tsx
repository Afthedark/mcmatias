import { useState } from 'react';
import {
  LayoutGrid,
  Plus,
  Search,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { AnularServicioModal } from '@/features/servicios_tecnicos/components/AnularServicioModal';
import { DetalleServicioModal } from '@/features/servicios_tecnicos/components/DetalleServicioModal';
import { FormatoBoletaServicioModal } from '@/features/servicios_tecnicos/components/FormatoBoletaServicioModal';
import { ServicioFormView } from '@/features/servicios_tecnicos/components/ServicioFormView';
import { ServiciosTable } from '@/features/servicios_tecnicos/components/ServiciosTable';
import { useServiciosTecnicos } from '@/features/servicios_tecnicos/hooks/useServiciosTecnicos';
import type {
  FormatoBoletaServicio,
  ServicioTecnico,
} from '@/features/servicios_tecnicos/types/servicio.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function ServiciosTecnicosPage() {
  const {
    servicios,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    estadoFiltro,
    vistaActual,
    canViewMisServicios,
    canCreateServicios,
    setCurrentPage,
    setSearchInput,
    setEstadoFiltro,
    setVistaActual,
    reload,
  } = useServiciosTecnicos();

  const [formOpen, setFormOpen] = useState(false);
  const [editingServicio, setEditingServicio] =
    useState<ServicioTecnico | null>(null);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [servicioAnular, setServicioAnular] = useState<ServicioTecnico | null>(
    null,
  );
  const [servicioImprimir, setServicioImprimir] =
    useState<ServicioTecnico | null>(null);

  const handleSelectFormato = (
    idServicio: number,
    formato: FormatoBoletaServicio,
  ) => {
    window.open(
      `/boleta-servicio/${idServicio}?formato=${formato}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  if (formOpen) {
    return (
      <ServicioFormView
        editingServicio={editingServicio}
        onCancel={() => {
          setFormOpen(false);
          setEditingServicio(null);
        }}
        onSaved={(saved, openPrint) => {
          setFormOpen(false);
          setEditingServicio(null);
          reload();
          if (openPrint) {
            setServicioImprimir(saved);
          }
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Wrench className="h-6 w-6 text-blue-600" />
            Servicios Técnicos
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Órdenes de reparación, seguimiento de estados, técnicos y boletas
          </p>
        </div>

        {canCreateServicios && (
          <button
            type="button"
            onClick={() => {
              setEditingServicio(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nuevo Servicio
          </button>
        )}
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por N° servicio, cliente, dispositivo..."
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

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Toggle Todos / Mis Servicios (roles 3 y 5) */}
            {canViewMisServicios && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setVistaActual('todos')}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition',
                    vistaActual === 'todos'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700',
                  ].join(' ')}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setVistaActual('mios')}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition',
                    vistaActual === 'mios'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700',
                  ].join(' ')}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Mis Servicios
                </button>
              </div>
            )}

            {/* Filtro por estado */}
            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              aria-label="Filtrar por estado"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">Todos los estados</option>
              <option value="En Reparación">En Reparación</option>
              <option value="Para Retirar">Para Retirar</option>
              <option value="Entregado">Entregado</option>
              <option value="Anulado">Anulado</option>
            </select>
          </div>
        </div>

        {/* Table / Loader */}
        {loading ? (
          <Loader message="Cargando servicios técnicos..." />
        ) : (
          <ServiciosTable
            servicios={servicios}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim() || estadoFiltro)}
            onViewDetail={(s) => setDetalleId(s.id_servicio)}
            onPrint={(s) => setServicioImprimir(s)}
            onEdit={(s) => {
              setEditingServicio(s);
              setFormOpen(true);
            }}
            onAnular={(s) => setServicioAnular(s)}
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

      {/* Modales */}
      <DetalleServicioModal
        servicioId={detalleId}
        onClose={() => setDetalleId(null)}
      />

      <AnularServicioModal
        servicio={servicioAnular}
        onClose={() => setServicioAnular(null)}
        onAnulado={reload}
      />

      <FormatoBoletaServicioModal
        servicio={servicioImprimir}
        onClose={() => setServicioImprimir(null)}
        onSelectFormato={handleSelectFormato}
      />
    </div>
  );
}
