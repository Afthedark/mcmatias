import { useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Banknote, CheckCircle2, QrCode, Wallet, X } from 'lucide-react';
import { serviciosApi } from '@/features/servicios_tecnicos/api/serviciosApi';
import type {
  ServicioTecnico,
  TipoPagoServicio,
} from '@/features/servicios_tecnicos/types/servicio.types';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';
import { formatCurrency } from '@/shared/utils/formatters';

interface CobrarServicioModalProps {
  servicio: ServicioTecnico | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function CobrarServicioModal({
  servicio,
  onClose,
  onSuccess,
}: CobrarServicioModalProps) {
  const [tipoPago, setTipoPago] = useState<TipoPagoServicio>('Efectivo');
  const [montoEfectivo, setMontoEfectivo] = useState('');
  const [montoQr, setMontoQr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!servicio) return null;

  const costoTotal = Number(servicio.costo_estimado || 0);
  const adelanto = Number(servicio.adelanto || 0);
  const saldoPendiente = Math.max(0, Number((costoTotal - adelanto).toFixed(2)));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    let efec = 0;
    let qr = 0;

    if (saldoPendiente > 0) {
      if (tipoPago === 'Efectivo') {
        efec = saldoPendiente;
      } else if (tipoPago === 'QR') {
        qr = saldoPendiente;
      } else {
        efec = Number(montoEfectivo || 0);
        qr = Number(montoQr || 0);
        if (efec < 0 || qr < 0) {
          showToast('Los montos no pueden ser negativos.', 'warning');
          return;
        }
        if (Math.abs(efec + qr - saldoPendiente) > 0.01) {
          showToast(
            `En pago mixto, Efectivo + QR debe sumar exactamente ${formatCurrency(saldoPendiente)}.`,
            'warning',
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      await serviciosApi.cobrarSaldo(servicio.id_servicio, {
        tipo_pago: tipoPago,
        monto_efectivo: efec,
        monto_qr: qr,
      });
      showToast(
        saldoPendiente > 0
          ? `Saldo de ${formatCurrency(saldoPendiente)} cobrado y servicio entregado.`
          : 'Servicio marcado como entregado correctamente.',
        'success',
      );
      onSuccess();
    } catch (err) {
      let msg = 'No se pudo liquidar el servicio.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.error) msg = String(data.error);
        else if (data?.detail) msg = String(data.detail);
      }
      showErrorAlert('Error al cobrar saldo', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Liquidar Pago y Entregar
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Orden {servicio.numero_servicio} — {servicio.nombre_cliente || 'Cliente'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Resumen financiero */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Monto total del servicio:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {formatCurrency(costoTotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Adelanto ya pagado:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                - {formatCurrency(adelanto)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-slate-700">
              <span className="text-slate-900 dark:text-slate-100">
                Saldo pendiente a cobrar:
              </span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatCurrency(saldoPendiente)}
              </span>
            </div>
          </div>

          {saldoPendiente > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Método de Pago de la Liquidación
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'Efectivo', label: 'Efectivo', icon: Banknote },
                    { id: 'QR', label: 'QR', icon: QrCode },
                    { id: 'Mixto', label: 'Mixto', icon: Wallet },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = tipoPago === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTipoPago(opt.id)}
                      className={[
                        'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition',
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800',
                      ].join(' ')}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {tipoPago === 'Mixto' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Efectivo (Bs)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={montoEfectivo}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMontoEfectivo(val);
                        const num = Number(val || 0);
                        if (!Number.isNaN(num) && num >= 0 && num <= saldoPendiente) {
                          setMontoQr((saldoPendiente - num).toFixed(2));
                        }
                      }}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      QR (Bs)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={montoQr}
                      onChange={(e) => setMontoQr(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? 'Procesando...'
                : saldoPendiente > 0
                  ? `Cobrar ${formatCurrency(saldoPendiente)} y Entregar`
                  : 'Confirmar Entrega'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
