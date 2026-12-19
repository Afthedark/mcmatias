import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Lock, Warehouse, X } from 'lucide-react';
import { almacenesApi } from '@/features/almacenes/api/almacenesApi';
import type {
  Almacen,
  AlmacenPayload,
} from '@/features/almacenes/types/almacen.types';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import { showToast } from '@/shared/utils/alerts';

interface AlmacenFormModalProps {
  isOpen: boolean;
  editingAlmacen: Almacen | null;
  isSuperAdmin: boolean;
  userSucursalId: number | null;
  sucursales: Sucursal[];
  onClose: () => void;
  onSaved: () => void;
}

export function AlmacenFormModal({
  isOpen,
  editingAlmacen,
  isSuperAdmin,
  userSucursalId,
  sucursales,
  onClose,
  onSaved,
}: AlmacenFormModalProps) {
  const [nombre, setNombre] = useState('');
  const [idSucursal, setIdSucursal] = useState('');
  const [esPrincipal, setEsPrincipal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingAlmacen) {
      setNombre(editingAlmacen.nombre);
      setIdSucursal(String(editingAlmacen.id_sucursal));
      setEsPrincipal(editingAlmacen.es_principal);
    } else {
      setNombre('');
      setIdSucursal(
        !isSuperAdmin && userSucursalId ? String(userSucursalId) : '',
      );
      setEsPrincipal(false);
    }
  }, [isOpen, editingAlmacen, isSuperAdmin, userSucursalId]);

  if (!isOpen) return null;

  const targetSucursalId =
    idSucursal || (!isSuperAdmin && userSucursalId ? String(userSucursalId) : '');
  const sucursalSeleccionada = sucursales.find(
    (s) => String(s.id_sucursal) === targetSucursalId,
  );
  const ubicacionAutomatica =
    sucursalSeleccionada?.direccion ||
    editingAlmacen?.ubicacion ||
    (targetSucursalId
      ? 'Sin dirección registrada en la sucursal'
      : 'Selecciona una sucursal para cargar su dirección');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!nombre.trim()) {
      setErrorMsg('El nombre del almacén es obligatorio.');
      return;
    }

    const payload: AlmacenPayload = {
      nombre: nombre.trim(),
      es_principal: esPrincipal,
      ...(isSuperAdmin && idSucursal ? { id_sucursal: Number(idSucursal) } : {}),
    };

    setSaving(true);
    try {
      if (editingAlmacen) {
        await almacenesApi.update(editingAlmacen.id_almacen, payload);
        showToast('Almacén actualizado', 'success');
      } else {
        await almacenesApi.create(payload);
        showToast('Almacén creado', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data) {
        const data = err.response.data as ApiErrorPayload;
        if (data.detail) {
          setErrorMsg(String(data.detail));
          return;
        }
        const entries = Object.entries(data as Record<string, unknown>).map(
          ([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`,
        );
        if (entries.length > 0) {
          setErrorMsg(entries.join(' | '));
          return;
        }
      }
      setErrorMsg('No se pudo guardar el almacén.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Warehouse className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingAlmacen ? 'Editar Almacén' : 'Nuevo Almacén'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {isSuperAdmin && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sucursal *
              </label>
              <select
                required
                disabled={Boolean(editingAlmacen)}
                value={idSucursal}
                onChange={(e) => setIdSucursal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Selecciona una sucursal</option>
                {sucursales.map((s) => (
                  <option key={s.id_sucursal} value={s.id_sucursal}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nombre del Almacén *
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Depósito Central, Vitrina, Almacén 2..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              Ubicación (Dirección de la Sucursal)
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={ubicacionAutomatica}
              className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Se obtiene automáticamente de Gestión de Sucursales (no editable).
            </p>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200">
            <input
              type="checkbox"
              checked={esPrincipal}
              onChange={(e) => setEsPrincipal(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Marcar como Almacén Principal de la sucursal</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
