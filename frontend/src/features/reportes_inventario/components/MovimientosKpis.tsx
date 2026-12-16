import { ArrowLeftRight, PackagePlus, ShoppingBag, Sliders } from 'lucide-react';
import type { MovimientosResumen } from '@/features/reportes_inventario/types/movimientos.types';

interface MovimientosKpisProps {
  resumen: MovimientosResumen;
}

export function MovimientosKpis({ resumen }: MovimientosKpisProps) {
  const cards = [
    {
      title: 'Ingresos de Stock',
      value: resumen.ingresos,
      subtitle: 'Entradas registradas',
      icon: PackagePlus,
      cls: 'bg-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-600/20',
    },
    {
      title: 'Cambios de Almacén',
      value: resumen.cambios_almacen,
      subtitle: 'Transferencias entre sucursales',
      icon: ArrowLeftRight,
      cls: 'bg-blue-600 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-600/20',
    },
    {
      title: 'Ajustes de Inventario',
      value: resumen.ajustes,
      subtitle: 'Correcciones de stock',
      icon: Sliders,
      cls: 'bg-amber-600 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/20',
    },
    {
      title: 'Salidas por Venta',
      value: resumen.ventas,
      subtitle: 'Movimientos de POS',
      icon: ShoppingBag,
      cls: 'bg-slate-800 bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-slate-700/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.title} className={`rounded-xl p-5 shadow-md ${c.cls}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
                  {c.title}
                </p>
                <p className="mt-2 text-2xl font-bold">{c.value}</p>
                <p className="mt-1.5 text-xs opacity-90">{c.subtitle}</p>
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
