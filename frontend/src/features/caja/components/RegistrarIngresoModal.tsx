import { useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ArrowDownLeft, X } from 'lucide-react';
import { cajaApi } from '@/features/caja/api/cajaApi';
import type {
  EgresoMetodoPago,
  IngresoCategoria,
} from '@/features/caja/types/caja.types';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';

interface RegistrarIngresoModalProps {
  isOpen: boolean;
  idSucursal?: number;
  onClose: () => void;
  onSaved: () => void;
}

const CATEGORIAS: IngresoCategoria[] = [
  'Devolución de Vuelto',
  'Cambio / Sencillo',
  'Reposición de Fondos',
  'Otros',
];

export function RegistrarIngresoModal({
  isOpen,
  idSucursal,
  onClose,
  onSaved,
}: RegistrarIngresoModalProps) {
  const [concepto, setConcepto] = useState('');
  const [categoria, setCategoria] = useState<IngresoCategoria>(
    'Devolución de Vuelto',
  );
  const [monto, setMonto] = useState('');
  const [metodoPago, setMetodoPago] = useState<EgresoMetodoPago>('Efectivo');
  const [comprobante, setComprobante] = useState('');
  const [nota, setNota] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const montoNum = Number(monto);
    if (!concepto.trim()) {
      showToast('Ingresa el concepto del ingreso', 'warning');
      return;
    }
    if (!monto || Number.isNaN(montoNum) || montoNum <= 0) {
      showToast('Ingresa un monto válido mayor a 0', 'warning');
      return;
    }
    if (!nota.trim()) {
      showToast('La nota justificativa del ingreso es obligatoria', 'warning');
      return;
    }

    setSaving(true);
    try {
      await cajaApi.createIngreso({
        concepto: concepto.trim(),
        categoria,
        monto: montoNum,
        metodo_pago: metodoPago,
        numero_comprobante: comprobante.trim() || undefined,
        nota: nota.trim(),
        ...(idSucursal ? { id_sucursal: idSucursal } : {}),
      });
      showToast('Ingreso a caja registrado correctamente', 'success');
      setConcepto('');
      setMonto('');
      setComprobante('');
      setNota('');
      onSaved();
      onClose();
    } catch (err) {
      let msg = 'No se pudo registrar el ingreso a caja.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.detail) msg = String(data.detail);
        else if (data?.nota) msg = String(data.nota);
        else if (data?.monto) msg = String(data.monto);
      }
      showErrorAlert('Error al registrar ingreso', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <ArrowDownLeft className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Registrar Ingreso a Caja
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cambio / sencillo, reposición de fondos o devolución de vuelto
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Concepto *
            </label>
            <input
              type="text"
              required
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder="Ej: Devolución vuelto de repuesto / Ingreso de cambio"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Categoría *
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as IngresoCategoria)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Monto (Bs) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Método de Ingreso *
              </label>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value as EgresoMetodoPago)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="QR">QR / Transferencia</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                N° Comprobante / Referencia (Opcional)
              </label>
              <input
                type="text"
                value={comprobante}
                onChange={(e) => setComprobante(e.target.value)}
                placeholder="Ej: REND-001"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nota / Detalle Obligatorio *
            </label>
            <textarea
              rows={3}
              required
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Ej: Técnico devuelve Bs 30 sobrantes de los Bs 300 entregados para compra de repuesto..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <ArrowDownLeft className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Registrar Ingreso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
