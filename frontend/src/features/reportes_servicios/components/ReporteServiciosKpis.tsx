import { CheckCircle2, PackageCheck, Wrench } from 'lucide-react';
import type { ReporteServiciosKpis as KpisData } from '@/features/reportes_servicios/types/reporteServicios.types';
import { formatCurrency } from '@/shared/utils/formatters';

interface ReporteServiciosKpisProps {
  kpis: KpisData;
}

export function ReporteServiciosKpis({ kpis }: ReporteServiciosKpisProps) {
  const cards = [
    {
      title: 'Ingresos Realizados (Entregados)',
      amount: formatCurrency(kpis.monto_entregado),
      count: kpis.transacciones_entregado,
      subtitle: 'serv. entregados',
      icon: CheckCircle2,
      containerClass:
        'bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-600/20',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      title: 'Para Retirar (Listos)',
      amount: formatCurrency(kpis.monto_para_retirar),
      count: kpis.transacciones_para_retirar,
      subtitle: 'serv. listos',
      icon: PackageCheck,
      containerClass:
        'bg-gradient-to-br from-sky-600 to-blue-700 text-white shadow-sky-600/20',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      title: 'En Proceso (Taller)',
      amount: formatCurrency(kpis.monto_en_reparacion),
      count: kpis.transacciones_en_reparacion,
      subtitle: 'serv. en taller',
      icon: Wrench,
      containerClass:
        'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/20',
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
                  {card.amount}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium opacity-95">
                  <Icon className="h-4 w-4" />
                  <span>
                    {card.count} {card.subtitle}
                  </span>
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
