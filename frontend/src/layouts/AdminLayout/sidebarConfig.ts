import {
  ArrowLeftRight,
  Banknote,
  BarChart3,
  BookmarkCheck,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Store,
  Tags,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { canAccessRoute } from '@/shared/rbac/permissions';

export interface SidebarNavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

export interface SidebarSection {
  title?: string;
  items: SidebarNavItem[];
}

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Logística',
    items: [
      { path: '/productos', label: 'Productos e Inventario', icon: Package },
      { path: '/almacenes', label: 'Almacenes', icon: Warehouse },
      {
        path: '/categorias-productos',
        label: 'Categorías Productos',
        icon: Tags,
      },
    ],
  },
  {
    title: 'Ventas & Clientes',
    items: [
      { path: '/caja-inicio', label: 'Caja Inicio', icon: Wallet },
      { path: '/ventas', label: 'Ventas', icon: ShoppingCart },
      { path: '/servicios-tecnicos', label: 'Servicios Técnicos', icon: Wrench },
      {
        path: '/categorias-servicios',
        label: 'Categorías Servicios',
        icon: BookmarkCheck,
      },
      { path: '/clientes', label: 'Clientes', icon: Users },
    ],
  },
  {
    title: 'Reportes y Gráficos',
    items: [
      {
        path: '/reportes-servicios',
        label: 'Reportes Servicios',
        icon: Wrench,
      },
      { path: '/reportes-ventas', label: 'Reportes Ventas', icon: BarChart3 },
      {
        path: '/reportes-cobranzas',
        label: 'Reporte Cobranzas y Egresos de Caja',
        icon: Banknote,
      },
      {
        path: '/reportes-inventario',
        label: 'Reportes Inventario',
        icon: ArrowLeftRight,
      },
    ],
  },
  {
    title: 'Configuración',
    items: [
      { path: '/sucursales', label: 'Sucursales', icon: Store },
      { path: '/usuarios', label: 'Usuarios y Roles', icon: UserCog },
    ],
  },
];

export const ROUTE_TITLES: Record<string, string> = SIDEBAR_SECTIONS.flatMap(
  (section) => section.items,
).reduce<Record<string, string>>((acc, item) => {
  acc[item.path] = item.label;
  return acc;
}, {});

export function getFilteredSidebarSections(
  roleNumber: number | null | undefined,
): SidebarSection[] {
  return SIDEBAR_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) =>
      canAccessRoute(roleNumber, item.path),
    ),
  })).filter((section) => section.items.length > 0);
}
