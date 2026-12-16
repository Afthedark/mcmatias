import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Eye, EyeOff, Save, UserCog, X } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { usuariosApi } from '@/features/usuarios/api/usuariosApi';
import type {
  RolItem,
  SucursalRef,
  Usuario,
  UsuarioPayload,
} from '@/features/usuarios/types/usuario.types';
import { ROLES } from '@/shared/rbac/permissions';
import { showToast } from '@/shared/utils/alerts';

interface UsuarioFormModalProps {
  isOpen: boolean;
  editingUsuario: Usuario | null;
  roles: RolItem[];
  sucursales: SucursalRef[];
  onClose: () => void;
  onSaved: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UsuarioFormModal({
  isOpen,
  editingUsuario,
  roles,
  sucursales,
  onClose,
  onSaved,
}: UsuarioFormModalProps) {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.numero_rol === ROLES.SUPER_ADMIN;
  const isEditing = Boolean(editingUsuario);

  const [nombreApellido, setNombreApellido] = useState('');
  const [correoElectronico, setCorreoElectronico] = useState('');
  const [idRol, setIdRol] = useState('');
  const [idSucursal, setIdSucursal] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activo, setActivo] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Temporalmente oculto desde frontend: evitar asignar el rol Técnico al crear/editar usuarios
  const availableRoles = roles.filter((r) => {
    if (r.numero_rol === ROLES.TECNICO) return false;
    if (!isSuperAdmin && r.numero_rol === ROLES.SUPER_ADMIN) return false;
    return true;
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);

    if (editingUsuario) {
      setNombreApellido(editingUsuario.nombre_apellido || '');
      setCorreoElectronico(editingUsuario.correo_electronico || '');
      setIdRol(String(editingUsuario.id_rol));
      setIdSucursal(String(editingUsuario.id_sucursal));
      setActivo(Boolean(editingUsuario.activo));
    } else {
      setNombreApellido('');
      setCorreoElectronico('');
      setIdRol('');
      setIdSucursal(
        !isSuperAdmin && currentUser?.id_sucursal
          ? String(currentUser.id_sucursal)
          : '',
      );
      setActivo(true);
    }
  }, [isOpen, editingUsuario, isSuperAdmin, currentUser?.id_sucursal]);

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

    if (!trimmedName || !trimmedEmail) {
      setErrorMsg('Nombre y correo electrónico son obligatorios.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('El formato del correo electrónico no es válido.');
      return;
    }
    if (!idRol) {
      setErrorMsg('Debe seleccionar un rol.');
      return;
    }

    const finalSucursal =
      !isSuperAdmin && currentUser?.id_sucursal
        ? currentUser.id_sucursal
        : Number(idSucursal);

    if (!finalSucursal) {
      setErrorMsg('Debe seleccionar una sucursal.');
      return;
    }

    if (!isEditing && !password) {
      setErrorMsg('La contraseña es obligatoria para nuevos usuarios.');
      return;
    }

    if (password || confirmPassword) {
      if (password.length < 4) {
        setErrorMsg('La contraseña debe tener al menos 4 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Las contraseñas no coinciden.');
        return;
      }
    }

    const payload: UsuarioPayload = {
      nombre_apellido: trimmedName,
      correo_electronico: trimmedEmail,
      id_rol: Number(idRol),
      id_sucursal: finalSucursal,
      activo,
    };
    if (password) {
      payload.password = password;
    }

    setSaving(true);
    try {
      if (editingUsuario) {
        await usuariosApi.update(editingUsuario.id_usuario, payload);
        showToast('Usuario actualizado correctamente', 'success');
      } else {
        await usuariosApi.create(payload);
        showToast('Usuario creado correctamente', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data) {
        const data = err.response.data;
        if (typeof data === 'object') {
          const parts = Object.entries(data as Record<string, unknown>).map(
            ([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`,
          );
          if (parts.length > 0) {
            setErrorMsg(parts.join(' | '));
            return;
          }
        }
      }
      setErrorMsg('Error al guardar el usuario.');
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
      aria-labelledby="usuario-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <UserCog className="h-5 w-5" />
            </div>
            <h2
              id="usuario-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEditing ? 'Editar Usuario' : 'Nuevo Usuario'}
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
          id="usuario-form"
          onSubmit={handleSubmit}
          className="sidebar-scroll flex-1 space-y-4 overflow-y-auto p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="usrNombre"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Nombre y Apellido *
              </label>
              <input
                id="usrNombre"
                type="text"
                required
                autoFocus
                value={nombreApellido}
                onChange={(e) => setNombreApellido(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="usrEmail"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Email / Usuario *
              </label>
              <input
                id="usrEmail"
                type="email"
                required
                value={correoElectronico}
                onChange={(e) => setCorreoElectronico(e.target.value)}
                placeholder="nombre@ejemplo.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="usrRol"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Rol *
              </label>
              <select
                id="usrRol"
                required
                value={idRol}
                onChange={(e) => setIdRol(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Seleccione un rol...</option>
                {availableRoles.map((r) => (
                  <option key={r.id_rol} value={r.id_rol}>
                    {r.nombre_rol}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="usrSucursal"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Sucursal *
              </label>
              <select
                id="usrSucursal"
                required
                disabled={!isSuperAdmin}
                value={idSucursal}
                onChange={(e) => setIdSucursal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-400"
              >
                <option value="">Seleccione una sucursal...</option>
                {sucursales.map((s) => (
                  <option key={s.id_sucursal} value={s.id_sucursal}>
                    {s.nombre}
                  </option>
                ))}
              </select>
              {!isSuperAdmin && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Asignada automáticamente a tu sucursal.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="usrPassword"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Contraseña {!isEditing && '*'}
              </label>
              <div className="relative">
                <input
                  id="usrPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required={!isEditing}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isEditing
                  ? 'Dejar vacío para mantener la contraseña actual.'
                  : 'Mínimo 4 caracteres.'}
              </p>
            </div>

            <div>
              <label
                htmlFor="usrConfirmPassword"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Confirmar Contraseña {!isEditing && '*'}
              </label>
              <input
                id="usrConfirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required={!isEditing}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
            <span>Usuario Activo</span>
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
            form="usuario-form"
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
