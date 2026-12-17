import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ProfileSettingsModal } from '@/features/profile/components/ProfileSettingsModal';
import { ROUTE_TITLES } from '@/layouts/AdminLayout/sidebarConfig';
import { useTheme } from '@/shared/context/ThemeContext';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

interface HeaderProps {
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

export function Header({ onToggleCollapse, onOpenMobile }: HeaderProps) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentTitle = ROUTE_TITLES[location.pathname] ?? 'Panel';
  const initials = (user?.nombre_apellido || 'U')
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    const confirmed = await showConfirmDialog({
      title: '¿Cerrar sesión?',
      text: 'Se cerrará tu sesión actual en Multicentro Matias.',
      confirmButtonText: 'Cerrar sesión',
      icon: 'question',
    });
    if (confirmed) {
      logout();
      showToast('Sesión cerrada correctamente', 'info');
      navigate('/login', { replace: true });
    }
  };

  return (
    <>
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 lg:px-6">
      {/* Left: Toggle + Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Abrir menú lateral"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:inline-flex"
          aria-label="Colapsar menú lateral"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-sm md:flex"
        >
          <Link
            to="/dashboard"
            className="text-slate-500 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
          >
            Inicio
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" />
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {currentTitle}
          </span>
        </nav>
      </div>

      {/* Right: Branch badge + Theme Toggle + User Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        {user?.nombre_sucursal && (
          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 md:flex">
            <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>{user.nombre_sucursal}</span>
          </div>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label="Cambiar tema"
        >
          {isDark ? (
            <Sun className="h-5 w-5 text-amber-400" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </button>

        {/* User menu */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            title="Perfil y ajustes"
            className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-expanded={menuOpen}
            aria-haspopup="true"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-xs">
              {initials}
            </div>
            <div className="hidden sm:block">
              <p className="max-w-[140px] truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                {user?.nombre_apellido || 'Usuario'}
              </p>
              <p className="max-w-[140px] truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.nombre_rol || ''}
              </p>
            </div>
            <Settings className="h-4 w-4 text-slate-500 transition-transform duration-200 group-hover:rotate-45 dark:text-slate-400" />
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {user?.nombre_apellido}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {user?.correo_electronico}
                </p>
                <span className="mt-1.5 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                  {user?.nombre_rol}
                </span>
              </div>

              <div className="p-1.5">
                <div className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                  <User className="h-4 w-4" />
                  <span>Sucursal: {user?.nombre_sucursal || '-'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setProfileModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4" />
                  <span>Ajustes</span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
    <ProfileSettingsModal
      isOpen={profileModalOpen}
      onClose={() => setProfileModalOpen(false)}
    />
    </>
  );
}
