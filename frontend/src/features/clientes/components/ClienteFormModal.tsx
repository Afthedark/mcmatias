import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Save, Users, X } from 'lucide-react';
import { clientesApi } from '@/features/clientes/api/clientesApi';
import type { Cliente } from '@/features/clientes/types/cliente.types';
import { showToast } from '@/shared/utils/alerts';

interface ClienteFormModalProps {
  isOpen: boolean;
  editingCliente: Cliente | null;
  onClose: () => void;
  onSaved: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ClienteFormModal({
  isOpen,
  editingCliente,
  onClose,
  onSaved,
}: ClienteFormModalProps) {
  const [nombreApellido, setNombreApellido] = useState('');
  const [cedulaIdentidad, setCedulaIdentidad] = useState('');
  const [celular, setCelular] = useState('');
  const [otroCelular, setOtroCelular] = useState('');
  const [correoElectronico, setCorreoElectronico] = useState('');
  const [direccion, setDireccion] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isEditing = Boolean(editingCliente);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingCliente) {
      setNombreApellido(editingCliente.nombre_apellido || '');
      setCedulaIdentidad(editingCliente.cedula_identidad || '');
      setCelular(editingCliente.celular || '');
      setOtroCelular(editingCliente.otro_numero_celular || '');
      setCorreoElectronico(editingCliente.correo_electronico || '');
      setDireccion(editingCliente.direccion || '');
    } else {
      setNombreApellido('');
      setCedulaIdentidad('');
      setCelular('');
      setOtroCelular('');
      setCorreoElectronico('');
      setDireccion('');
    }
  }, [isOpen, editingCliente]);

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

    const trimmedName = nombreApellido.trim();
    const trimmedEmail = correoElectronico.trim();

    if (!trimmedName) {
      setErrorMsg('El nombre y apellido son obligatorios.');
      return;
    }
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('El formato del correo electrónico no es válido.');
      return;
    }

    const payload = {
      nombre_apellido: trimmedName,
      cedula_identidad: cedulaIdentidad.trim(),
      celular: celular.trim(),
      otro_numero_celular: otroCelular.trim(),
      correo_electronico: trimmedEmail,
      direccion: direccion.trim(),
    };

    setSaving(true);
    try {
      if (editingCliente) {
        await clientesApi.update(editingCliente.id_cliente, payload);
        showToast('Cliente actualizado correctamente', 'success');
      } else {
        await clientesApi.create(payload);
        showToast('Cliente creado correctamente', 'success');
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
      setErrorMsg('Error al guardar el cliente.');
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
      aria-labelledby="cliente-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Users className="h-5 w-5" />
            </div>
            <h2
              id="cliente-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEditing ? 'Editar Cliente' : 'Nuevo Cliente'}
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
          id="cliente-form"
          onSubmit={handleSubmit}
          className="sidebar-scroll flex-1 space-y-4 overflow-y-auto p-6"
        >
          <div>
            <label
              htmlFor="cliNombre"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nombre y Apellido *
            </label>
            <input
              id="cliNombre"
              type="text"
              required
              autoFocus
              value={nombreApellido}
              onChange={(e) => setNombreApellido(e.target.value)}
              placeholder="Ej: Juan Pérez"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cliCI"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cédula de Identidad
              </label>
              <input
                id="cliCI"
                type="text"
                value={cedulaIdentidad}
                onChange={(e) => setCedulaIdentidad(e.target.value)}
                placeholder="Ej: 12345678"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="cliEmail"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Email
              </label>
              <input
                id="cliEmail"
                type="email"
                value={correoElectronico}
                onChange={(e) => setCorreoElectronico(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cliCelular"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Celular
              </label>
              <input
                id="cliCelular"
                type="tel"
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                placeholder="Ej: 77000000"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="cliOtroCelular"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Otro Celular (Opcional)
              </label>
              <input
                id="cliOtroCelular"
                type="tel"
                value={otroCelular}
                onChange={(e) => setOtroCelular(e.target.value)}
                placeholder="Opcional"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cliDireccion"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Dirección
            </label>
            <textarea
              id="cliDireccion"
              rows={2}
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              placeholder="Dirección domiciliaria o referencia..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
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
            form="cliente-form"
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
