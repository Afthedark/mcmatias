import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { AlertTriangle, X, XCircle } from 'lucide-react';
import { serviciosApi } from '@/features/servicios_tecnicos/api/serviciosApi';
import type { ServicioTecnico } from '@/features/servicios_tecnicos/types/servicio.types';
import { showToast } from '@/shared/utils/alerts';

interface AnularServicioModalProps {
  servicio: ServicioTecnico | null;
  onClose: () => void;
  onAnulado: () => void;
}

export function AnularServicioModal({
  servicio,
  onClose,
  onAnulado,
}: AnularServicioModalProps) {
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!servicio) return;
    setMotivo('');
    setErrorMsg(null);
  }, [servicio]);

  if (!servicio) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = motivo.trim();
    if (!trimmed) {
      setErrorMsg('Debe ingresar el motivo de la anulación.');
      return;
    }

    setSaving(true);
    try {
      await serviciosApi.anular(servicio.id_servicio, trimmed);
      showToast('Servicio técnico anulado correctamente', 'success');
      onAnulado();
      onClose();
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data?.error) {
        setErrorMsg(String(err.response.data.error));
      } else {
        setErrorMsg('Error al anular el servicio.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!saving) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="anular-servicio-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-6 py-4 dark:border-amber-500/20 dark:bg-amber-500/10">
          <h2
            id="anular-servicio-title"
            className="flex items-center gap-2 text-base font-bold text-amber-900 dark:text-amber-300"
          >
            <AlertTriangle className="h-5 w-5" />
            Anular Servicio
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1 text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-500/20"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="anular-servicio-form" onSubmit={handleSubmit} className="space-y-4 p-6">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            ¿Está seguro de anular la orden{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {servicio.numero_servicio}
            </strong>
            ?
          </p>

          <div>
            <label
              htmlFor="motivoAnulacionServicio"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Motivo de anulación *
            </label>
            <textarea
              id="motivoAnulacionServicio"
              rows={3}
              required
              autoFocus
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ingrese el motivo de la anulación..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Esta acción no se puede deshacer. El servicio quedará marcado como
            anulado.
          </p>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {errorMsg}
            </div>
          )}
        </form>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="anular-servicio-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
          >
            <XCircle className="h-4 w-4" />
            {saving ? 'Anulando...' : 'Anular Servicio'}
          </button>
        </div>
      </div>
    </div>
  );
}
