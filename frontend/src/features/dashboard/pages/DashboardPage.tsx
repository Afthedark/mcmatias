import {
  CalendarDays,
  CalendarRange,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react';
import { DashboardCharts } from '@/features/dashboard/components/DashboardCharts';
import { KpiCards } from '@/features/dashboard/components/KpiCards';
import { LatestSalesTable } from '@/features/dashboard/components/LatestSalesTable';
import { LatestServicesTable } from '@/features/dashboard/components/LatestServicesTable';
import { useDashboard } from '@/features/dashboard/hooks/useDashboard';
import { Loader } from '@/shared/components/Loader';

export function DashboardPage() {
  const { data, loading, chartView, setChartView, reload } = useDashboard();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <LayoutDashboard className="h-6 w-6 text-blue-600" />
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Resumen general de ventas, inventario, clientes y servicios técnicos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector Día / Mes */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setChartView('day')}
              className={[
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition',
                chartView === 'day'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Por Día
            </button>
            <button
              type="button"
              onClick={() => setChartView('month')}
              className={[
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition',
                chartView === 'month'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              Por Mes
            </button>
          </div>

          <button
            type="button"
            onClick={() => void reload()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {loading ? (
        <Loader message="Cargando indicadores del dashboard..." />
      ) : (
        <>
          <KpiCards kpis={data.kpis} />
          <DashboardCharts
            ventas={data.ventas}
            servicios={data.servicios}
            viewMode={chartView}
          />
          <div className="grid grid-cols-1 gap-6">
            <LatestSalesTable ventas={data.ventas} />
            <LatestServicesTable servicios={data.servicios} />
          </div>
        </>
      )}
    </div>
  );
}
