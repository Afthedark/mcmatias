import { NavLink } from 'react-router-dom';
import { Cpu, X } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { getFilteredSidebarSections } from '@/layouts/AdminLayout/sidebarConfig';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user } = useAuth();
  const sections = getFilteredSidebarSections(user?.numero_rol);

  const sidebarContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200 select-none">
      {/* Brand Logo (AdminLTE style) */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-4">
        <div className="group/brand flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-600/30 transition-transform duration-300 group-hover/brand:scale-105 group-hover/brand:rotate-3">
            <Cpu className="h-5 w-5 transition-transform duration-300 group-hover/brand:scale-110" />
          </div>
          {!isCompact && (
            <div className="min-w-0 transition-opacity duration-200">
              <p className="truncate text-sm font-bold tracking-wide text-white">
                Multicentro Matias
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {user?.nombre_sucursal || 'Panel Administrativo'}
              </p>
            </div>
          )}
        </div>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:rotate-90 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar-scroll flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {sections.map((section, idx) => (
          <div
            key={section.title ?? `section-${idx}`}
            className="sidebar-item-enter"
            style={{ animationDelay: `${idx * 45}ms` }}
          >
            {section.title && !isCompact && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase transition-opacity duration-200">
                {section.title}
              </p>
            )}
            {section.title && isCompact && (
              <div className="my-2 border-t border-slate-800 transition-opacity duration-200" />
            )}

            <ul className="space-y-1">
              {section.items.map((item, itemIdx) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.path}
                    className="sidebar-item-enter"
                    style={{
                      animationDelay: `${idx * 45 + itemIdx * 25}ms`,
                    }}
                  >
                    <NavLink
                      to={item.path}
                      onClick={onCloseMobile}
                      title={isCompact ? item.label : undefined}
                      className={({ isActive }) =>
                        [
                          'group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-out active:scale-[0.98]',
                          isCompact ? 'justify-center px-2' : 'hover:translate-x-1',
                          isActive
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                            : 'text-slate-300 hover:bg-slate-800/90 hover:text-white',
                        ].join(' ')
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {!isCompact && (
                            <span
                              className={[
                                'absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-cyan-300 transition-all duration-200',
                                isActive
                                  ? 'scale-y-100 opacity-100'
                                  : 'scale-y-0 opacity-0 group-hover:scale-y-75 group-hover:bg-blue-400/70 group-hover:opacity-100',
                              ].join(' ')}
                            />
                          )}
                          <Icon
                            className={[
                              'h-4 w-4 shrink-0 transition-transform duration-200 ease-out',
                              isActive
                                ? 'scale-110'
                                : 'group-hover:scale-110 group-hover:text-blue-400',
                            ].join(' ')}
                          />
                          {!isCompact && (
                            <span className="truncate leading-tight transition-transform duration-200">
                              {item.label}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Sidebar Bottom User Badge */}
      {!isCompact && user && (
        <div className="border-t border-slate-800 p-3">
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-800/70 px-3 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-bold text-blue-400">
              {user.nombre_apellido.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {user.nombre_apellido}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {user.nombre_rol}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 hidden border-r border-slate-800 transition-all duration-300 ease-in-out lg:block',
          collapsed ? 'w-[72px]' : 'w-64',
        ].join(' ')}
      >
        {sidebarContent(collapsed)}
      </aside>

      {/* Mobile Drawer Overlay */}
      <div
        className={[
          'fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 lg:hidden',
          mobileOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      {/* Mobile Drawer */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-out lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {sidebarContent(false)}
      </aside>
    </>
  );
}
