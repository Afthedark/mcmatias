import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Save, Store, X } from 'lucide-react';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { showToast } from '@/shared/utils/alerts';

interface SucursalFormModalProps {
  isOpen: boolean;
  editingSucursal: Sucursal | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SucursalFormModal({
  isOpen,
  editingSucursal,
  onClose,
  onSaved,
}: SucursalFormModalProps) {
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [numeroCel1, setNumeroCel1] = useState('');
  const [numeroCel2, setNumeroCel2] = useState('');
  const [activo, setActivo] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isEditing = Boolean(editingSucursal);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingSucursal) {
      setNombre(editingSucursal.nombre || '');
      setDireccion(editingSucursal.direccion || '');
      setNumeroCel1(editingSucursal.numero_cel1 || '');
      setNumeroCel2(editingSucursal.numero_cel2 || '');
      setActivo(Boolean(editingSucursal.activo));
    } else {
      setNombre('');
      setDireccion('');
      setNumeroCel1('');
      setNumeroCel2('');
      setActivo(true);
    }
  }, [isOpen, editingSucursal]);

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

    const trimmedName = nombre.trim();
    if (!trimmedName) {
      setErrorMsg('El nombre de la sucursal es obligatorio.');
      return;
    }

    const payload = {
      nombre: trimmedName,
      direccion: direccion.trim(),
      numero_cel1: numeroCel1.trim(),
      numero_cel2: numeroCel2.trim(),
      activo,
    };

    setSaving(true);
    try {
      if (editingSucursal) {
        await sucursalesApi.update(editingSucursal.id_sucursal, payload);
        showToast('Sucursal actualizada correctamente', 'success');
      } else {
        await sucursalesApi.create(payload);
        showToast('Sucursal creada correctamente', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data) {
        const data = err.response.data;
        if (typeof data === 'object') {
          const parts = Object.values(data as Record<string, unknown>).flatMap(
            (v) => (Array.isArray(v) ? v.map(String) : [String(v)]),
          );
          if (parts.length > 0) {
            setErrorMsg(parts.join(' '));
            return;
          }
        }
      }
      setErrorMsg('Error al guardar la sucursal.');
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
      aria-labelledby="sucursal-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <Store className="h-5 w-5" />
            </div>
            <h2
              id="sucursal-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEditing ? 'Editar Sucursal' : 'Nueva Sucursal'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          id="sucursal-form"
          onSubmit={handleSubmit}
          className="sidebar-scroll flex-1 space-y-4 overflow-y-auto p-6"
        >
          <div>
            <label
              htmlFor="sucNombre"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nombre *
            </label>
            <input
              id="sucNombre"
              type="text"
              required
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Casa Matriz"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="sucDireccion"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Dirección
            </label>
            <textarea
              id="sucDireccion"
              rows={3}
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              placeholder="Ej. Av. Principal 123"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sucCel1"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Celular 1
              </label>
              <input
                id="sucCel1"
                type="tel"
                value={numeroCel1}
                onChange={(e) => setNumeroCel1(e.target.value)}
                placeholder="Ej. 70000000"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="sucCel2"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Celular 2
              </label>
              <input
                id="sucCel2"
                type="tel"
                value={numeroCel2}
                onChange={(e) => setNumeroCel2(e.target.value)}
                placeholder="Opcional"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={activo}
              onChange={(e) => setActivo(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Sucursal Activa</span>
          </label>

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
            form="sucursal-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}
