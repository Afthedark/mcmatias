export type RoleNumber = 1 | 2 | 3 | 4 | 5;

export const ROLES = {
  SUPER_ADMIN: 1,
  ADMIN: 2,
  TECNICO: 3,
  CAJERO: 4,
  TECNICO_CAJERO: 5,
} as const;

interface RolePermissions {
  routes: string[];
  actions: string[];
}

export const PERMISOS_ROL: Record<number, RolePermissions> = {
  [ROLES.SUPER_ADMIN]: {
    routes: ['*'],
    actions: ['*', 'ver_filtro_sucursal'],
  },
  [ROLES.ADMIN]: {
    routes: [
      '/dashboard',
      '/ventas',
      '/servicios-tecnicos',
      '/productos',
      '/inventario',
      '/categorias-productos',
      '/categorias-servicios',
      '/clientes',
      '/usuarios',
      '/reportes-ventas',
      '/reportes-servicios',
    ],
    actions: [
      'editar_mi_sucursal',
      'crear_servicios',
      'asignar_tecnico',
      'anular_ventas',
      'anular_servicios',
      'editar_clientes',
      'ver_reportes',
    ],
  },
  [ROLES.TECNICO]: {
    routes: [
      '/dashboard',
      '/servicios-tecnicos',
      '/categorias-servicios',
      '/clientes',
    ],
    actions: ['editar_clientes', 'ver_mis_servicios', 'anular_servicios'],
  },
  [ROLES.CAJERO]: {
    routes: [
      '/dashboard',
      '/ventas',
      '/productos',
      '/inventario',
      '/categorias-productos',
      '/clientes',
    ],
    actions: ['crear_ventas', 'anular_ventas', 'editar_clientes'],
  },
  [ROLES.TECNICO_CAJERO]: {
    routes: [
      '/dashboard',
      '/ventas',
      '/servicios-tecnicos',
      '/productos',
      '/inventario',
      '/categorias-productos',
      '/categorias-servicios',
      '/clientes',
    ],
    actions: [
      'crear_ventas',
      'anular_ventas',
      'anular_servicios',
      'editar_clientes',
      'crear_servicios',
      'asignar_tecnico',
      'ver_mis_servicios',
    ],
  },
};

export function canAccessRoute(roleNumber: number | null | undefined, routePath: string): boolean {
  if (!roleNumber) return false;
  const perms = PERMISOS_ROL[roleNumber];
  if (!perms) return false;
  if (perms.routes.includes('*')) return true;
  return perms.routes.includes(routePath);
}

export function canPerformAction(roleNumber: number | null | undefined, action: string): boolean {
  if (!roleNumber) return false;
  const perms = PERMISOS_ROL[roleNumber];
  if (!perms) return false;
  if (perms.actions.includes('*')) return true;
  return perms.actions.includes(action);
}
