import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Boxes, Save, X } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { inventarioApi } from '@/features/inventario/api/inventarioApi';
import { ProductSearchSelect } from '@/features/inventario/components/ProductSearchSelect';
import type {
  InventarioItem,
  SucursalOption,
} from '@/features/inventario/types/inventario.types';
import { ROLES } from '@/shared/rbac/permissions';
import { showToast } from '@/shared/utils/alerts';

interface InventarioFormModalProps {
  isOpen: boolean;
  editingItem: InventarioItem | null;
  sucursales: SucursalOption[];
  onClose: () => void;
  onSaved: () => void;
}

function extractApiError(error: unknown): string {
  if (error instanceof AxiosError && error.response?.data) {
    const data = error.response.data;
    if (typeof data === 'string') return data;
    if (typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      if (Array.isArray(obj.non_field_errors) && obj.non_field_errors[0]) {
        return 'Este producto ya tiene un registro de inventario en la sucursal seleccionada.';
      }
      const parts = Object.entries(obj).map(
        ([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`,
      );
      if (parts.length > 0) return parts.join(' | ');
    }
  }
  return 'Error al guardar el registro de inventario.';
}

export function InventarioFormModal({
  isOpen,
  editingItem,
  sucursales,
  onClose,
  onSaved,
}: InventarioFormModalProps) {
  const { user } = useAuth();
  const isSuperAdmin = user?.numero_rol === ROLES.SUPER_ADMIN;

  const [idProducto, setIdProducto] = useState<number | null>(null);
  const [productoLabel, setProductoLabel] = useState('');
  const [idSucursal, setIdSucursal] = useState<string>('');
  const [cantidad, setCantidad] = useState<string>('0');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [productoError, setProductoError] = useState(false);

  const isEditing = Boolean(editingItem);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setProductoError(false);

    if (editingItem) {
      setIdProducto(editingItem.id_producto);
      setProductoLabel(editingItem.nombre_producto);
      setIdSucursal(String(editingItem.id_sucursal));
      setCantidad(String(editingItem.cantidad));
    } else {
      setIdProducto(null);
      setProductoLabel('');
      setCantidad('0');
      if (!isSuperAdmin && user?.id_sucursal) {
        setIdSucursal(String(user.id_sucursal));
      } else {
        setIdSucursal('');
      }
    }
  }, [isOpen, editingItem, isSuperAdmin, user?.id_sucursal]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setProductoError(false);

    if (!idProducto) {
      setProductoError(true);
      setErrorMsg('Por favor seleccione un producto.');
      return;
    }

    const finalSucursalId =
      !isSuperAdmin && user?.id_sucursal
        ? user.id_sucursal
        : Number(idSucursal);

    if (!finalSucursalId) {
      setErrorMsg('Por favor seleccione una sucursal.');
      return;
    }

    const parsedQty = Number(cantidad);
    if (cantidad === '' || Number.isNaN(parsedQty) || parsedQty < 0 || !Number.isInteger(parsedQty)) {
      setErrorMsg('Por favor ingrese una cantidad entera válida (0 o mayor).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id_producto: idProducto,
        id_sucursal: finalSucursalId,
        cantidad: parsedQty,
      };

      if (editingItem) {
        await inventarioApi.update(editingItem.id_inventario, payload);
        showToast('Inventario actualizado correctamente', 'success');
      } else {
        await inventarioApi.create(payload);
        showToast('Registro de inventario creado correctamente', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(extractApiError(err));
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
      aria-labelledby="inventario-modal-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-600/10 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
              <Boxes className="h-5 w-5" />
            </div>
            <h2
              id="inventario-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEditing
                ? 'Editar Registro de Inventario'
                : 'Nuevo Registro de Inventario'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form id="inventario-form" onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Producto *
            </label>
            <ProductSearchSelect
              value={idProducto}
              selectedLabel={productoLabel}
              hasError={productoError}
              onChange={(id, label) => {
                setIdProducto(id);
                setProductoLabel(label);
                setProductoError(false);
              }}
            />
          </div>

          <div>
            <label
              htmlFor="inventarioSucursal"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Sucursal *
            </label>
            <select
              id="inventarioSucursal"
              required
              disabled={!isSuperAdmin}
              value={idSucursal}
              onChange={(e) => setIdSucursal(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-400"
            >
              <option value="">Seleccione sucursal...</option>
              {sucursales.map((suc) => (
                <option key={suc.id_sucursal} value={suc.id_sucursal}>
                  {suc.nombre}
                </option>
              ))}
            </select>
            {!isSuperAdmin && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Asignada automáticamente a tu sucursal actual.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="inventarioCantidad"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cantidad *
            </label>
            <input
              id="inventarioCantidad"
              type="number"
              min="0"
              step="1"
              required
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {errorMsg}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="inventario-form"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}
