import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Save, Tags, X } from 'lucide-react';
import { categoriasApi } from '@/features/categorias/api/categoriasApi';
import type {
  Categoria,
  CategoriaTipo,
} from '@/features/categorias/types/categoria.types';
import { showToast } from '@/shared/utils/alerts';

interface CategoriaFormModalProps {
  isOpen: boolean;
  tipo: CategoriaTipo;
  editingCategoria: Categoria | null;
  onClose: () => void;
  onSaved: () => void;
}

function extractApiError(error: unknown): string {
  if (error instanceof AxiosError && error.response?.data) {
    const data = error.response.data;
    if (typeof data === 'string') return data;
    if (typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      if (Array.isArray(obj.nombre_categoria) && obj.nombre_categoria[0]) {
        return String(obj.nombre_categoria[0]);
      }
      if (Array.isArray(obj.non_field_errors) && obj.non_field_errors[0]) {
        return 'Ya existe una categoría con ese nombre para este tipo.';
      }
      const parts = Object.values(obj).flatMap((v) =>
        Array.isArray(v) ? v.map(String) : [String(v)],
      );
      if (parts.length > 0) return parts.join(' ');
    }
  }
  return 'Error al guardar la categoría.';
}

export function CategoriaFormModal({
  isOpen,
  tipo,
  editingCategoria,
  onClose,
  onSaved,
}: CategoriaFormModalProps) {
  const [nombre, setNombre] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isEditing = Boolean(editingCategoria);
  const tipoLabel = tipo === 'producto' ? 'Producto' : 'Servicio Técnico';

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setNombre(editingCategoria?.nombre_categoria || '');
  }, [isOpen, editingCategoria]);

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

    const trimmed = nombre.trim();
    if (!trimmed) {
      setErrorMsg('El nombre de la categoría es obligatorio.');
      return;
    }

    setSaving(true);
    try {
      if (editingCategoria) {
        await categoriasApi.update(editingCategoria.id_categoria, {
          nombre_categoria: trimmed,
          tipo,
        });
        showToast('Categoría actualizada correctamente', 'success');
      } else {
        await categoriasApi.create({
          nombre_categoria: trimmed,
          tipo,
        });
        showToast('Categoría creada correctamente', 'success');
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
      aria-labelledby="categoria-modal-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Tags className="h-5 w-5" />
            </div>
            <h2
              id="categoria-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEditing
                ? `Editar Categoría de ${tipoLabel}`
                : `Nueva Categoría de ${tipoLabel}`}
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
        <form id="categoria-form" onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="nombreCategoria"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nombre *
            </label>
            <input
              id="nombreCategoria"
              type="text"
              required
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={
                tipo === 'producto' ? 'Ej. Laptops, Accesorios' : 'Ej. Hardware Celular'
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500 dark:text-slate-400">
              Tipo
            </label>
            <input
              type="text"
              value={tipoLabel}
              disabled
              className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400"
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
            form="categoria-form"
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
