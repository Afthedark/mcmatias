import { Lock, ShieldCheck } from 'lucide-react';
import type { RolItem } from '@/features/usuarios/types/usuario.types';
import { ROLES } from '@/shared/rbac/permissions';

interface RolesReadOnlyPanelProps {
  roles: RolItem[];
}

const ROLE_META: Record<
  number,
  { scope: string; description: string; badgeClass: string }
> = {
  [ROLES.SUPER_ADMIN]: {
    scope: 'Global (todas las sucursales)',
    description:
      'Acceso total al sistema: sucursales, usuarios, reportes globales, catálogo, ventas y servicios técnicos.',
    badgeClass:
      'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
  },
  [ROLES.ADMIN]: {
    scope: 'Solo su sucursal',
    description:
      'Administra su sucursal: usuarios, ventas, servicios técnicos, productos/stock, clientes y reportes.',
    badgeClass:
      'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300',
  },
  [ROLES.TECNICO]: {
    scope: 'Solo su sucursal',
    description:
      'Gestiona y actualiza sus órdenes de servicio técnico asignadas, categorías de servicios y clientes.',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  },
  [ROLES.CAJERO]: {
    scope: 'Solo su sucursal',
    description:
      'Registra y anula ventas en el POS, gestiona productos/stock, categorías de productos y clientes.',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  [ROLES.TECNICO_CAJERO]: {
    scope: 'Solo su sucursal',
    description:
      'Combina funciones de Técnico y Cajero: ventas en POS, recepción/gestión de servicios técnicos, productos y clientes.',
    badgeClass:
      'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300',
  },
};

export function RolesReadOnlyPanel({ roles }: RolesReadOnlyPanelProps) {
  return (
    <div className="space-y-4 p-5">
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <span>
          Los roles están <strong>predefinidos por el sistema</strong> y son de
          solo lectura. Se asignan directamente al crear o editar un usuario.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((rol) => {
          const meta = ROLE_META[rol.numero_rol] ?? {
            scope: 'Definido por el sistema',
            description: 'Rol predefinido del sistema.',
            badgeClass:
              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
          };

          return (
            <div
              key={rol.id_rol}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {rol.nombre_rol}
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                >
                  Rol #{rol.numero_rol}
                </span>
              </div>

              <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Alcance: {meta.scope}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {meta.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
