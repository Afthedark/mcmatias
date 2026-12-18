import { useEffect, useState } from 'react';
import { FileText, Image as ImageIcon, X, XCircle } from 'lucide-react';
import { serviciosApi } from '@/features/servicios_tecnicos/api/serviciosApi';
import {
  EstadoServicioBadge,
  TipoPagoServicioBadge,
} from '@/features/servicios_tecnicos/components/ServiciosTable';
import type { ServicioTecnico } from '@/features/servicios_tecnicos/types/servicio.types';
import { Loader } from '@/shared/components/Loader';
import { showToast } from '@/shared/utils/alerts';
import {
  formatCurrency,
  formatDateTime,
  resolveMediaUrl,
} from '@/shared/utils/formatters';

interface DetalleServicioModalProps {
  servicioId: number | null;
  onClose: () => void;
}

export function DetalleServicioModal({
  servicioId,
  onClose,
}: DetalleServicioModalProps) {
  const [servicio, setServicio] = useState<ServicioTecnico | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!servicioId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const data = await serviciosApi.getById(servicioId);
        if (!cancelled) setServicio(data);
      } catch {
        if (!cancelled) {
          showToast('Error al cargar el detalle del servicio', 'error');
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
  }, [servicioId, onClose]);

  useEffect(() => {
    if (!servicioId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [servicioId, onClose]);

  if (!servicioId) return null;

  const fotos = servicio
    ? [servicio.foto_1, servicio.foto_2, servicio.foto_3]
        .map((f) => resolveMediaUrl(f))
        .filter((f): f is string => Boolean(f))
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detalle-servicio-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <FileText className="h-5 w-5" />
            </div>
            <h2
              id="detalle-servicio-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Detalle del Servicio {servicio?.numero_servicio ?? ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="sidebar-scroll flex-1 space-y-5 overflow-y-auto p-6">
          {loading || !servicio ? (
            <Loader message="Cargando detalle del servicio..." />
          ) : (
            <>
              {servicio.estado === 'Anulado' && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  <p className="flex items-center gap-2 font-bold">
                    <XCircle className="h-4 w-4" />
                    Servicio Anulado
                  </p>
                  <p className="mt-1">
                    <strong>Motivo:</strong>{' '}
                    {servicio.motivo_anulacion || 'No especificado'}
                  </p>
                  <p className="mt-0.5 text-xs opacity-85">
                    <strong>Fecha:</strong>{' '}
                    {servicio.fecha_anulacion
                      ? formatDateTime(servicio.fecha_anulacion)
                      : '-'}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="space-y-2">
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      N° Servicio:{' '}
                    </span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {servicio.numero_servicio}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Cliente:{' '}
                    </span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {servicio.nombre_cliente || '-'}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Teléfono:{' '}
                    </span>
                    <span>{servicio.celular_cliente || '-'}</span>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Dispositivo:{' '}
                    </span>
                    <span>
                      {[servicio.marca_dispositivo, servicio.modelo_dispositivo]
                        .filter(Boolean)
                        .join(' ') || '-'}
                    </span>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Categoría:{' '}
                    </span>
                    <span>{servicio.nombre_categoria || '-'}</span>
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      Estado:
                    </span>
                    <EstadoServicioBadge estado={servicio.estado} />
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Técnico Asignado:{' '}
                    </span>
                    <span>{servicio.nombre_tecnico_asignado || 'Sin asignar'}</span>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Monto a Cobrar:{' '}
                    </span>
                    <strong>{formatCurrency(servicio.costo_estimado || 0)}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Total Insumos:{' '}
                    </span>
                    <span>{formatCurrency(servicio.costo_repuesto || 0)}</span>
                  </p>
                  {servicio.insumos && servicio.insumos.length > 0 && (
                    <div className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700/70 dark:bg-slate-800/50">
                      <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
                        Detalle de Insumos:
                      </p>
                      <ul className="space-y-0.5">
                        {servicio.insumos.map((insumo, idx) => (
                          <li
                            key={insumo.id_insumo ?? idx}
                            className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300"
                          >
                            <span>• {insumo.nombre}</span>
                            <span className="font-medium">
                              {formatCurrency(insumo.costo || 0)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Utilidad:{' '}
                    </span>
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(
                        servicio.utilidad ??
                          Number(servicio.costo_estimado || 0) -
                            Number(servicio.costo_repuesto || 0),
                      )}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Adelanto:{' '}
                    </span>
                    <strong className="text-blue-600 dark:text-blue-400">
                      {formatCurrency(servicio.adelanto || 0)}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">
                      Saldo:{' '}
                    </span>
                    <strong className="text-rose-600 dark:text-rose-400">
                      {formatCurrency(servicio.saldo || 0)}
                    </strong>
                  </p>
                  {servicio.pagos && servicio.pagos.length > 0 && (
                    <div className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700/70 dark:bg-slate-800/50">
                      <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
                        Movimientos de Pago:
                      </p>
                      <ul className="space-y-1">
                        {servicio.pagos.map((pago) => (
                          <li
                            key={pago.id_pago}
                            className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300"
                          >
                            <span>
                              • {pago.concepto} ({pago.tipo_pago}) —{' '}
                              {formatDateTime(pago.fecha_pago)}
                            </span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(pago.monto)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      Método de Pago:
                    </span>
                    <TipoPagoServicioBadge tipoPago={servicio.tipo_pago} />
                    {servicio.tipo_pago === 'Mixto' && (
                      <span className="text-xs text-slate-600 dark:text-slate-300">
                        (Efectivo: {formatCurrency(servicio.monto_efectivo || 0)} · QR:{' '}
                        {formatCurrency(servicio.monto_qr || 0)})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ingreso: {formatDateTime(servicio.fecha_inicio)} · Entrega:{' '}
                    {servicio.fecha_entrega
                      ? formatDateTime(servicio.fecha_entrega)
                      : 'Pendiente'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Atendido por: {servicio.nombre_usuario || '-'} · Sucursal:{' '}
                    {servicio.nombre_sucursal || '-'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                  Descripción del Problema
                </h3>
                <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm whitespace-pre-wrap text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                  {servicio.descripcion_problema || 'Sin descripción.'}
                </p>
              </div>

              <div>
                <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                  <ImageIcon className="h-4 w-4 text-blue-600" />
                  Fotos Adjuntas ({fotos.length})
                </h3>
                {fotos.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No se adjuntaron fotos para este servicio.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {fotos.map((url, i) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                      >
                        <img
                          src={url}
                          alt={`Foto ${i + 1} del servicio`}
                          className="h-36 w-full object-cover transition group-hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
