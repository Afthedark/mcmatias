import { useEffect, useState } from 'react';
import { Receipt, X, XCircle } from 'lucide-react';
import { ventasApi } from '@/features/ventas/api/ventasApi';
import type { DetalleVenta, Venta } from '@/features/ventas/types/venta.types';
import { Loader } from '@/shared/components/Loader';
import { showToast } from '@/shared/utils/alerts';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface DetalleVentaModalProps {
  ventaId: number | null;
  onClose: () => void;
}

export function DetalleVentaModal({
  ventaId,
  onClose,
}: DetalleVentaModalProps) {
  const [venta, setVenta] = useState<Venta | null>(null);
  const [detalles, setDetalles] = useState<DetalleVenta[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ventaId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const [v, det] = await Promise.all([
          ventasApi.getById(ventaId),
          ventasApi.getDetalles(ventaId),
        ]);
        if (!cancelled) {
          setVenta(v);
          setDetalles(det);
        }
      } catch {
        if (!cancelled) {
          showToast('Error al cargar el detalle de la venta', 'error');
          onClose();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [ventaId, onClose]);

  useEffect(() => {
    if (!ventaId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [ventaId, onClose]);

  if (!ventaId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detalle-venta-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Receipt className="h-5 w-5" />
            </div>
            <h2
              id="detalle-venta-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Detalle de Venta {venta?.numero_boleta ?? ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="sidebar-scroll flex-1 space-y-5 overflow-y-auto p-6">
          {loading || !venta ? (
            <Loader message="Cargando detalle de venta..." />
          ) : (
            <>
              {venta.estado === 'Anulada' && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  <p className="flex items-center gap-2 font-bold">
                    <XCircle className="h-4 w-4" />
                    Venta Anulada
                  </p>
                  <p className="mt-1">
                    <strong>Motivo:</strong>{' '}
                    {venta.motivo_anulacion || 'No especificado'}
                  </p>
                  <p className="mt-0.5 text-xs opacity-85">
                    <strong>Fecha de anulación:</strong>{' '}
                    {venta.fecha_anulacion
                      ? formatDateTime(venta.fecha_anulacion)
                      : '-'}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Cliente
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {venta.nombre_cliente || 'Sin cliente'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Vendedor
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {venta.nombre_usuario || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Fecha
                  </span>
                  <p className="font-medium text-slate-700 dark:text-slate-200">
                    {formatDateTime(venta.fecha_venta)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Método de Pago
                  </span>
                  <p className="font-medium text-slate-700 dark:text-slate-200">
                    {venta.tipo_pago}
                  </p>
                  {venta.tipo_pago === 'Mixto' && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Efectivo: {formatCurrency(venta.monto_efectivo || 0)} · QR:{' '}
                      {formatCurrency(venta.monto_qr || 0)}
                    </p>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Producto</th>
                      <th className="px-4 py-2.5 text-center">Cant.</th>
                      <th className="px-4 py-2.5 text-right">Precio Unit.</th>
                      <th className="px-4 py-2.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {detalles.map((d) => (
                      <tr key={d.id_detalle_venta}>
                        <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-100">
                          {d.nombre_producto || `Producto #${d.id_producto}`}
                        </td>
                        <td className="px-4 py-2.5 text-center text-slate-600 dark:text-slate-300">
                          {d.cantidad}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-300">
                          {formatCurrency(d.precio_venta)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-800 dark:text-slate-100">
                          {formatCurrency(d.cantidad * Number(d.precio_venta))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50">
                    <tr>
                      <th
                        colSpan={3}
                        className="px-4 py-3 text-right text-sm font-bold text-slate-700 dark:text-slate-200"
                      >
                        TOTAL:
                      </th>
                      <th className="px-4 py-3 text-right text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(venta.total_venta)}
                      </th>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
