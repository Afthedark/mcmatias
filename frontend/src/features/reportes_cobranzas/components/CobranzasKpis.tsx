import { ArrowDownLeft, ArrowUpRight, Receipt, Wallet } from 'lucide-react';
import type { CobranzasKpis as KpisData } from '@/features/reportes_cobranzas/types/cobranzas.types';
import { formatCurrency } from '@/shared/utils/formatters';

interface CobranzasKpisProps {
  kpis: KpisData;
}

export function CobranzasKpis({ kpis }: CobranzasKpisProps) {
  const cards = [
    {
      title: 'Total Cobrado',
      value: formatCurrency(kpis.total_cobrado),
      subtitle: `Efec: ${formatCurrency(kpis.cobrado_efectivo)} • QR: ${formatCurrency(kpis.cobrado_qr)}`,
      icon: ArrowDownLeft,
      containerClass:
        'bg-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-600/20',
    },
    {
      title: 'Total Egresos (Salidas)',
      value: formatCurrency(kpis.total_egresos),
      subtitle: `Efec: ${formatCurrency(kpis.egresos_efectivo)} • QR: ${formatCurrency(kpis.egresos_qr)}`,
      icon: ArrowUpRight,
      containerClass:
        'bg-rose-600 bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-rose-600/20',
    },
    {
      title: 'Saldo Neto del Periodo',
      value: formatCurrency(kpis.saldo_neto),
      subtitle: 'Cobranzas menos egresos',
      icon: Wallet,
      containerClass:
        'bg-blue-600 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-600/20',
    },
    {
      title: 'Operaciones',
      value: `${kpis.cantidad_cobranzas + kpis.cantidad_egresos}`,
      subtitle: `${kpis.cantidad_cobranzas} cobros • ${kpis.cantidad_egresos} egresos`,
      icon: Receipt,
      containerClass:
        'bg-slate-800 bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-slate-700/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`rounded-xl p-5 shadow-md ${card.containerClass}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
                  {card.title}
                </p>
                <p className="mt-2 truncate text-2xl font-bold tracking-tight">
                  {card.value}
                </p>
                <p className="mt-2 truncate text-xs font-medium opacity-90">
                  {card.subtitle}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
