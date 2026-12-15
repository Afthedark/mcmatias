import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Save, UserPlus, X } from 'lucide-react';
import { ventasApi } from '@/features/ventas/api/ventasApi';
import type { ClienteOption } from '@/features/ventas/types/venta.types';
import { showToast } from '@/shared/utils/alerts';

interface NuevoClienteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (cliente: ClienteOption) => void;
}

export function NuevoClienteModal({
  isOpen,
  onClose,
  onCreated,
}: NuevoClienteModalProps) {
  const [nombre, setNombre] = useState('');
  const [ci, setCi] = useState('');
  const [celular, setCelular] = useState('');
  const [otroCelular, setOtroCelular] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNombre('');
    setCi('');
    setCelular('');
    setOtroCelular('');
    setErrorMsg(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!nombre.trim()) {
      setErrorMsg('El nombre y apellido son obligatorios.');
      return;
    }

    setSaving(true);
    try {
      const created = await ventasApi.createCliente({
        nombre_apellido: nombre.trim(),
        cedula_identidad: ci.trim(),
        celular: celular.trim(),
        otro_numero_celular: otroCelular.trim(),
      });
      showToast('Cliente creado correctamente', 'success');
      onCreated(created);
      onClose();
    } catch {
      setErrorMsg('Error al crear el cliente.');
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
      aria-labelledby="nuevo-cliente-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <UserPlus className="h-5 w-5" />
            </div>
            <h2
              id="nuevo-cliente-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Nuevo Cliente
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

        <form id="nuevo-cliente-form" onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="ncNombre"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nombre y Apellido *
            </label>
            <input
              id="ncNombre"
              type="text"
              required
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="ncCI"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cédula de Identidad
            </label>
            <input
              id="ncCI"
              type="text"
              value={ci}
              onChange={(e) => setCi(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ncCelular"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Celular
              </label>
              <input
                id="ncCelular"
                type="tel"
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="ncOtroCelular"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Otro Celular (Opcional)
              </label>
              <input
                id="ncOtroCelular"
                type="tel"
                value={otroCelular}
                onChange={(e) => setOtroCelular(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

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
            form="nuevo-cliente-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar Cliente'}
          </button>
        </div>
      </div>
    </div>
  );
}
