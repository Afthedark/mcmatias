import { Package, ShoppingCart, Users, Wrench } from 'lucide-react';
import type { DashboardKpis } from '@/features/dashboard/types/dashboard.types';
import { formatCurrency } from '@/shared/utils/formatters';

interface KpiCardsProps {
  kpis: DashboardKpis;
}

export function KpiCards({ kpis }: KpiCardsProps) {
  const cards = [
    {
      label: 'Ventas del Mes',
      value: kpis.ventasMesCantidad.toLocaleString('es-BO'),
      subtext: formatCurrency(kpis.ventasMesMonto),
      icon: ShoppingCart,
      iconBg: 'bg-blue-600 text-white',
    },
    {
      label: 'Productos',
      value: kpis.totalProductos.toLocaleString('es-BO'),
      subtext: 'Catálogo activo',
      icon: Package,
      iconBg: 'bg-emerald-600 text-white',
    },
    {
      label: 'Clientes',
      value: kpis.totalClientes.toLocaleString('es-BO'),
      subtext: 'Registrados activos',
      icon: Users,
      iconBg: 'bg-amber-500 text-white',
    },
    {
      label: 'Servicios Técnicos',
      value: kpis.totalServicios.toLocaleString('es-BO'),
      subtext: 'Órdenes registradas',
      icon: Wrench,
      iconBg: 'bg-rose-600 text-white',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl shadow-xs ${card.iconBg}`}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                {card.label}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {card.value}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {card.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
