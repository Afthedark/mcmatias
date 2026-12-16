import { useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ArrowUpRight, X } from 'lucide-react';
import { cajaApi } from '@/features/caja/api/cajaApi';
import type {
  EgresoCategoria,
  EgresoMetodoPago,
} from '@/features/caja/types/caja.types';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';

interface RegistrarEgresoModalProps {
  isOpen: boolean;
  idSucursal?: number;
  onClose: () => void;
  onSaved: () => void;
}

const CATEGORIAS: EgresoCategoria[] = [
  'Insumos/Repuestos',
  'Gastos Operativos',
  'Proveedores',
  'Servicios Básicos',
  'Transporte',
  'Retiro de Caja',
  'Otros',
];

export function RegistrarEgresoModal({
  isOpen,
  idSucursal,
  onClose,
  onSaved,
}: RegistrarEgresoModalProps) {
  const [concepto, setConcepto] = useState('');
  const [categoria, setCategoria] =
    useState<EgresoCategoria>('Gastos Operativos');
  const [monto, setMonto] = useState('');
  const [metodoPago, setMetodoPago] = useState<EgresoMetodoPago>('Efectivo');
  const [numeroComprobante, setNumeroComprobante] = useState('');
  const [nota, setNota] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setConcepto('');
    setCategoria('Gastos Operativos');
    setMonto('');
    setMetodoPago('Efectivo');
    setNumeroComprobante('');
    setNota('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericMonto = Number(monto);
    if (!concepto.trim()) {
      showToast('Ingresa el concepto del egreso', 'warning');
      return;
    }
    if (Number.isNaN(numericMonto) || numericMonto <= 0) {
      showToast('El monto debe ser mayor a 0', 'warning');
      return;
    }
    if (!nota.trim()) {
      showToast('La nota justificativa es obligatoria', 'warning');
      return;
    }

    setSaving(true);
    try {
      await cajaApi.createEgreso({
        concepto: concepto.trim(),
        categoria,
        monto: numericMonto,
        metodo_pago: metodoPago,
        numero_comprobante: numeroComprobante.trim() || undefined,
        nota: nota.trim(),
        ...(idSucursal ? { id_sucursal: idSucursal } : {}),
      });
      showToast('Egreso de caja registrado', 'success');
      resetForm();
      onSaved();
      onClose();
    } catch (err) {
      let msg = 'No se pudo registrar el egreso.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.detail) msg = String(data.detail);
        else if (data?.nota) msg = String(data.nota);
        else if (data?.monto) msg = String(data.monto);
      }
      showErrorAlert('Error al registrar egreso', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="h-5 w-5 text-rose-600 dark:text-rose-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Registrar Egreso (Salida de Caja)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Concepto *
            </label>
            <input
              type="text"
              required
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder="Ej: Compra de cargadores, pago de mensajería..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Categoría *
              </label>
              <select
                value={categoria}
                onChange={(e) =>
                  setCategoria(e.target.value as EgresoCategoria)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Método de Salida *
              </label>
              <select
                value={metodoPago}
                onChange={(e) =>
                  setMetodoPago(e.target.value as EgresoMetodoPago)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Efectivo">Efectivo (descuenta caja física)</option>
                <option value="QR">QR / Transferencia</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                N° Comprobante / Recibo (Opcional)
              </label>
              <input
                type="text"
                value={numeroComprobante}
                onChange={(e) => setNumeroComprobante(e.target.value)}
                placeholder="Ej: FAC-00123"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nota / Justificación de la salida de dinero *
            </label>
            <textarea
              rows={3}
              required
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Detalla exactamente por qué sale el dinero de caja y quién lo recibe..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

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
              disabled={saving}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {saving ? 'Registrando...' : 'Registrar Egreso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
