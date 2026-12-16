import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Plus, Search, ShoppingCart, X } from 'lucide-react';
import { cajaApi } from '@/features/caja/api/cajaApi';
import { AnularVentaModal } from '@/features/ventas/components/AnularVentaModal';
import { DetalleVentaModal } from '@/features/ventas/components/DetalleVentaModal';
// Temporal hasta nuevo aviso: impresión directa en Panorámica 21 × 9 cm sin modal selector
// import { FormatoBoletaModal } from '@/features/ventas/components/FormatoBoletaModal';
import { NuevaVentaView } from '@/features/ventas/components/NuevaVentaView';
import { VentasTable } from '@/features/ventas/components/VentasTable';
import { useVentas } from '@/features/ventas/hooks/useVentas';
import type { FormatoBoleta, Venta } from '@/features/ventas/types/venta.types';
import { Loader } from '@/shared/components/Loader';
import { Pagination } from '@/shared/components/Pagination';

export function VentasPage() {
  const {
    ventas,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    reloadFirstPage,
  } = useVentas();

  const [creating, setCreating] = useState(false);
  const [detalleVentaId, setDetalleVentaId] = useState<number | null>(null);
  const [ventaAnular, setVentaAnular] = useState<Venta | null>(null);
  // Temporal hasta nuevo aviso: impresión directa en Panorámica 21 × 9 cm
  // const [ventaImprimir, setVentaImprimir] = useState<Venta | null>(null);
  const [cajaAbierta, setCajaAbierta] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    cajaApi
      .getEstadoActual(undefined, controller.signal)
      .then((res) => setCajaAbierta(res.abierta))
      .catch(() => {
        // Silencioso
      });
    return () => controller.abort();
  }, []);

  const handleSelectFormato = (idVenta: number, formato: FormatoBoleta) => {
    window.open(
      `/boleta-ventas/${idVenta}?formato=${formato}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  if (creating) {
    return (
      <NuevaVentaView
        onCancel={() => setCreating(false)}
        onCreated={(ventaCreada, openPrint) => {
          setCreating(false);
          reloadFirstPage();
          if (openPrint) {
            // Temporal hasta nuevo aviso: formato Panorámica 21 × 9 cm por defecto
            handleSelectFormato(ventaCreada.id_venta, 'panoramica');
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
            <ShoppingCart className="h-6 w-6 text-emerald-600" />
            Gestión de Ventas
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Registro de ventas, emisión de boletas y control de anulaciones
          </p>
        </div>

        <button
          type="button"
          disabled={cajaAbierta === false}
          onClick={() => setCreating(true)}
          title={
            cajaAbierta === false
              ? 'Debes abrir caja en Caja Inicio para registrar ventas'
              : undefined
          }
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Nueva Venta
        </button>
      </div>

      {/* Aviso si aún no se inició la caja */}
      {cajaAbierta === false && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Caja cerrada:</strong> es obligatorio registrar la{' '}
              <strong>Caja Inicio</strong> de la jornada para poder crear
              ventas.
            </span>
          </div>
          <Link
            to="/caja-inicio"
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Ir a Caja Inicio
          </Link>
        </div>
      )}

      {/* Main Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar: Búsqueda 100% Backend */}
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="relative sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar venta (N° boleta, cliente o CI)..."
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
          <Loader message="Cargando ventas..." />
        ) : (
          <VentasTable
            ventas={ventas}
            currentPage={currentPage}
            hasSearch={Boolean(searchInput.trim())}
            onViewDetail={(v) => setDetalleVentaId(v.id_venta)}
            onPrint={(v) => handleSelectFormato(v.id_venta, 'panoramica')}
            onAnular={(v) => setVentaAnular(v)}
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
      <DetalleVentaModal
        ventaId={detalleVentaId}
        onClose={() => setDetalleVentaId(null)}
      />

      <AnularVentaModal
        venta={ventaAnular}
        onClose={() => setVentaAnular(null)}
        onAnulada={reload}
      />

      {/* Temporal hasta nuevo aviso: se imprime directo en Panorámica 21 × 9 cm */}
      {/* <FormatoBoletaModal
        venta={ventaImprimir}
        onClose={() => setVentaImprimir(null)}
        onSelectFormato={handleSelectFormato}
      /> */}
    </div>
  );
}
