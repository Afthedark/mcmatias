import { Banknote, Receipt, TrendingUp } from 'lucide-react';
import type { ReporteVentasKpis as KpisData } from '@/features/reportes_ventas/types/reporteVentas.types';
import { formatCurrency } from '@/shared/utils/formatters';

interface ReporteVentasKpisProps {
  kpis: KpisData;
}

export function ReporteVentasKpis({ kpis }: ReporteVentasKpisProps) {
  const cards = [
    {
      title: 'Total Vendido',
      value: formatCurrency(kpis.total_monto),
      subtitle: 'Ingresos netos',
      icon: Banknote,
      containerClass:
        'bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-600/20',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      title: 'Ganancia',
      value: formatCurrency(kpis.total_ganancia ?? 0),
      subtitle: 'Utilidad neta',
      icon: TrendingUp,
      containerClass:
        'bg-gradient-to-br from-cyan-600 to-sky-700 text-white shadow-cyan-600/20',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      title: 'Transacciones',
      value: String(kpis.total_transacciones),
      subtitle: 'Ventas completadas',
      icon: Receipt,
      containerClass:
        'bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-600/20',
      badgeClass: 'bg-white/20 text-white',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`rounded-xl p-5 shadow-md ${card.containerClass}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
                  {card.title}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight">
                  {card.value}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium opacity-95">
                  <Icon className="h-4 w-4" />
                  <span>{card.subtitle}</span>
                </p>
              </div>
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.badgeClass}`}
              >
                <Icon className="h-6 w-6" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
