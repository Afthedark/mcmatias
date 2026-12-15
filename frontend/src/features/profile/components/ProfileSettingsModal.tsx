import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import {
  Eye,
  EyeOff,
  Lock,
  Save,
  Store,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { profileApi } from '@/features/profile/api/profileApi';
import type { UpdateProfilePayload } from '@/features/profile/types/profile.types';
import { Loader } from '@/shared/components/Loader';
import { canPerformAction } from '@/shared/rbac/permissions';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extractDrfError(error: unknown): string {
  if (error instanceof AxiosError && error.response?.data) {
    const data = error.response.data;
    if (typeof data === 'string') return data;
    if (typeof data === 'object') {
      const parts: string[] = [];
      for (const value of Object.values(data as Record<string, unknown>)) {
        if (Array.isArray(value)) {
          parts.push(value.map(String).join(', '));
        } else if (value) {
          parts.push(String(value));
        }
      }
      if (parts.length > 0) return parts.join(' ');
    }
  }
  return 'Error al guardar los cambios del perfil.';
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
}: ProfileSettingsModalProps) {
  const { user, refreshProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Datos personales
  const [nombreApellido, setNombreApellido] = useState('');
  const [correoElectronico, setCorreoElectronico] = useState('');

  // Datos de sucursal (solo si tiene permiso editar_mi_sucursal)
  const [sucursalId, setSucursalId] = useState<number | null>(null);
  const [showSucursalSection, setShowSucursalSection] = useState(false);
  const [sucursalNombre, setSucursalNombre] = useState('');
  const [sucursalDireccion, setSucursalDireccion] = useState('');
  const [sucursalCel1, setSucursalCel1] = useState('');
  const [sucursalCel2, setSucursalCel2] = useState('');

  // Contraseña opcional
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const canEditBranch = canPerformAction(
    user?.numero_rol,
    'editar_mi_sucursal',
  );

  // Cargar datos frescos cada vez que se abre el modal
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const loadProfileData = async () => {
      setLoading(true);
      setErrorMsg(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowSucursalSection(false);
      setSucursalId(null);

      try {
        const profile = await profileApi.getProfile();
        if (cancelled) return;

        setNombreApellido(profile.nombre_apellido || '');
        setCorreoElectronico(profile.correo_electronico || '');

        if (canEditBranch && profile.id_sucursal) {
          try {
            const sucursal = await profileApi.getSucursal(profile.id_sucursal);
            if (cancelled) return;
            setSucursalId(profile.id_sucursal);
            setSucursalNombre(sucursal.nombre || '');
            setSucursalDireccion(sucursal.direccion || '');
            setSucursalCel1(sucursal.numero_cel1 || '');
            setSucursalCel2(sucursal.numero_cel2 || '');
            setShowSucursalSection(true);
          } catch {
            // Si falla la carga de sucursal, permitimos igual editar el perfil personal
          }
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('No se pudieron cargar los datos de tu perfil.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadProfileData();
    return () => {
      cancelled = true;
    };
  }, [isOpen, canEditBranch]);

  // Cerrar con Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = nombreApellido.trim();
    const trimmedEmail = correoElectronico.trim();

    if (!trimmedName || !trimmedEmail) {
      setErrorMsg('El nombre y el correo son obligatorios.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('El formato del correo electrónico no es válido.');
      return;
    }

    if (password || confirmPassword) {
      if (password !== confirmPassword) {
        setErrorMsg('Las contraseñas no coinciden.');
        return;
      }
      if (password.length < 4) {
        setErrorMsg('La contraseña debe tener al menos 4 caracteres.');
        return;
      }
    }

    setSaving(true);
    try {
      const profilePayload: UpdateProfilePayload = {
        nombre_apellido: trimmedName,
        correo_electronico: trimmedEmail,
      };
      if (password) {
        profilePayload.password = password;
        profilePayload.confirm_password = confirmPassword;
      }

      await profileApi.updateProfile(profilePayload);

      if (showSucursalSection && sucursalId && sucursalNombre.trim()) {
        await profileApi.updateSucursal(sucursalId, {
          nombre: sucursalNombre.trim(),
          direccion: sucursalDireccion.trim(),
          numero_cel1: sucursalCel1.trim(),
          numero_cel2: sucursalCel2.trim(),
        });
      }

      await refreshProfile();
      onClose();
      showToast('Perfil actualizado correctamente', 'success');

      if (password) {
        const shouldLogout = await showConfirmDialog({
          title: 'Contraseña actualizada',
          text: '¿Deseas cerrar sesión ahora para iniciar con tu nueva contraseña?',
          confirmButtonText: 'Sí, cerrar sesión',
          cancelButtonText: 'Seguir conectado',
          icon: 'question',
        });
        if (shouldLogout) {
          logout();
          navigate('/login', { replace: true });
        }
      }
    } catch (err) {
      setErrorMsg(extractDrfError(err));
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
      aria-labelledby="profile-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <UserCircle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Mi Perfil y Ajustes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Actualiza tus datos personales y contraseña
              </p>
            </div>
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

        {/* Body */}
        {loading ? (
          <div className="p-6">
            <Loader message="Cargando perfil..." />
          </div>
        ) : (
          <form
            id="profile-settings-form"
            onSubmit={handleSubmit}
            className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5"
          >
            {/* Datos personales */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="profileName"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Nombre Completo
                </label>
                <input
                  id="profileName"
                  type="text"
                  required
                  value={nombreApellido}
                  onChange={(e) => setNombreApellido(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="profileEmail"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Correo Electrónico
                </label>
                <input
                  id="profileEmail"
                  type="email"
                  required
                  value={correoElectronico}
                  onChange={(e) => setCorreoElectronico(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Sección Dinámica de Sucursal (Roles 1 y 2) */}
            {showSucursalSection && (
              <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <Store className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Datos de mi Sucursal
                </h3>

                <div>
                  <label
                    htmlFor="profileSucursalName"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Nombre de Sucursal
                  </label>
                  <input
                    id="profileSucursalName"
                    type="text"
                    value={sucursalNombre}
                    onChange={(e) => setSucursalNombre(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profileSucursalAddress"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Dirección
                  </label>
                  <input
                    id="profileSucursalAddress"
                    type="text"
                    value={sucursalDireccion}
                    onChange={(e) => setSucursalDireccion(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profileSucursalCel1"
                      className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Celular 1
                    </label>
                    <input
                      id="profileSucursalCel1"
                      type="tel"
                      placeholder="Ej: 77000000"
                      value={sucursalCel1}
                      onChange={(e) => setSucursalCel1(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profileSucursalCel2"
                      className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Celular 2
                    </label>
                    <input
                      id="profileSucursalCel2"
                      type="tel"
                      placeholder="Opcional"
                      value={sucursalCel2}
                      onChange={(e) => setSucursalCel2(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Cambio de contraseña */}
            <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Cambiar Contraseña
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Dejar en blanco si no deseas cambiar la contraseña
                </p>
              </div>

              <div>
                <label
                  htmlFor="profilePassword"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Nueva Contraseña
                </label>
                <div className="relative">
                  <input
                    id="profilePassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                  Mínimo 4 caracteres
                </p>
              </div>

              <div>
                <label
                  htmlFor="profileConfirmPassword"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirmar Contraseña
                </label>
                <input
                  id="profileConfirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Mensaje de error */}
            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {errorMsg}
              </div>
            )}
          </form>
        )}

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
            form="profile-settings-form"
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}
