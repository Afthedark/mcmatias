import { Search, Wallet, X } from 'lucide-react';
import { CajaAperturaCard } from '@/features/caja/components/CajaAperturaCard';
import { CajaHistorialTable } from '@/features/caja/components/CajaHistorialTable';
import { useCajaInicio } from '@/features/caja/hooks/useCajaInicio';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function CajaInicioPage() {
  const {
    user,
    isSuperAdmin,
    sucursales,
    selectedSucursalId,
    setSelectedSucursalId,
    estadoActual,
    cajas,
    loading,
    loadingEstado,
    submitting,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    abrirCaja,
    cerrarCaja,
    reloadEstado,
  } = useCajaInicio();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
          <Wallet className="h-6 w-6 text-blue-600" />
          Caja Inicio
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Apertura de caja al iniciar la jornada e historial de turnos
        </p>
      </div>

      {/* Tarjeta de Apertura / Estado Actual */}
      <CajaAperturaCard
        user={user}
        isSuperAdmin={isSuperAdmin}
        sucursales={sucursales}
        selectedSucursalId={selectedSucursalId}
        onChangeSucursalId={setSelectedSucursalId}
        estadoActual={estadoActual}
        loadingEstado={loadingEstado}
        submitting={submitting}
        onAbrirCaja={abrirCaja}
        onCerrarCaja={cerrarCaja}
        onEgresoCreated={() => void reloadEstado()}
      />

      {/* Historial de Aperturas */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Historial de Aperturas ({totalCount})
          </h2>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por encargado u observación..."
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
          <Loader message="Cargando historial de caja..." />
        ) : (
          <CajaHistorialTable
            cajas={cajas}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim())}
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
    </div>
  );
}
