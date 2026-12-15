import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import type { ChartOptions } from 'chart.js';
import { BarChart3, TrendingUp } from 'lucide-react';
import { Bar, Line } from 'react-chartjs-2';
import type {
  ChartViewMode,
  ServicioTecnicoItem,
  VentaItem,
} from '@/features/dashboard/types/dashboard.types';
import { useTheme } from '@/shared/context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

interface DashboardChartsProps {
  ventas: VentaItem[];
  servicios: ServicioTecnicoItem[];
  viewMode: ChartViewMode;
}

function buildBuckets(viewMode: ChartViewMode) {
  const now = new Date();
  const labels: string[] = [];
  const keys: string[] = [];

  if (viewMode === 'day') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      keys.push(key);
      labels.push(
        d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short' }),
      );
    }
  } else {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      keys.push(key);
      labels.push(
        d.toLocaleDateString('es-BO', { month: 'short', year: '2-digit' }),
      );
    }
  }

  return { labels, keys };
}

function toBucketKey(isoDate: string, viewMode: ChartViewMode): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  if (viewMode === 'day') {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function DashboardCharts({
  ventas,
  servicios,
  viewMode,
}: DashboardChartsProps) {
  const { isDark } = useTheme();
  const { labels, keys } = buildBuckets(viewMode);
  const periodLabel = viewMode === 'day' ? 'Últimos 7 días' : 'Últimos 6 meses';

  const ventasValidas = ventas.filter((v) => v.estado !== 'Anulada');

  const ventasMontoPorPeriodo = keys.map((key) =>
    ventasValidas
      .filter((v) => toBucketKey(v.fecha_venta, viewMode) === key)
      .reduce((acc, v) => acc + Number(v.total_venta || 0), 0),
  );

  const ventasCantidadPorPeriodo = keys.map(
    (key) =>
      ventasValidas.filter((v) => toBucketKey(v.fecha_venta, viewMode) === key)
        .length,
  );

  const serviciosPorPeriodo = keys.map(
    (key) =>
      servicios.filter((s) => toBucketKey(s.fecha_inicio, viewMode) === key)
        .length,
  );

  const estadosOrden = ['En Reparación', 'Para Retirar', 'Entregado', 'Anulado'];
  const serviciosPorEstado = estadosOrden.map(
    (estado) => servicios.filter((s) => s.estado === estado).length,
  );

  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';

  const baseOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: textColor },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
    },
  };

  const barOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: textColor },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor, precision: 0 },
        grid: { color: gridColor },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 1. Tendencia de Ventas (Bs) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-slate-100">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              Tendencia de Ventas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {periodLabel} (Ingresos en Bs)
            </p>
          </div>
        </div>
        <div className="h-64">
          <Line
            options={baseOptions}
            data={{
              labels,
              datasets: [
                {
                  label: 'Monto (Bs)',
                  data: ventasMontoPorPeriodo,
                  borderColor: '#2563eb',
                  backgroundColor: 'rgba(37, 99, 235, 0.15)',
                  fill: true,
                  tension: 0.35,
                },
              ],
            }}
          />
        </div>
      </div>

      {/* 2. Ventas por Período (Cantidad) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-slate-100">
              <BarChart3 className="h-4 w-4 text-emerald-600" />
              Ventas por Período
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {periodLabel} (Cantidad de ventas)
            </p>
          </div>
        </div>
        <div className="h-64">
          <Bar
            options={barOptions}
            data={{
              labels,
              datasets: [
                {
                  label: 'Ventas',
                  data: ventasCantidadPorPeriodo,
                  backgroundColor: 'rgba(16, 185, 129, 0.75)',
                  borderColor: '#059669',
                  borderWidth: 1,
                  borderRadius: 6,
                },
              ],
            }}
          />
        </div>
      </div>

      {/* 3. Tendencia de Servicios */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-slate-100">
              <TrendingUp className="h-4 w-4 text-amber-500" />
              Tendencia de Servicios
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {periodLabel} (Recepción de órdenes)
            </p>
          </div>
        </div>
        <div className="h-64">
          <Line
            options={baseOptions}
            data={{
              labels,
              datasets: [
                {
                  label: 'Servicios',
                  data: serviciosPorPeriodo,
                  borderColor: '#f59e0b',
                  backgroundColor: 'rgba(245, 158, 11, 0.16)',
                  fill: true,
                  tension: 0.35,
                },
              ],
            }}
          />
        </div>
      </div>

      {/* 4. Servicios por Estado */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-slate-100">
              <BarChart3 className="h-4 w-4 text-rose-600" />
              Servicios por Estado
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Distribución actual de órdenes
            </p>
          </div>
        </div>
        <div className="h-64">
          <Bar
            options={barOptions}
            data={{
              labels: estadosOrden,
              datasets: [
                {
                  label: 'Órdenes',
                  data: serviciosPorEstado,
                  backgroundColor: [
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                  ],
                  borderRadius: 6,
                },
              ],
            }}
          />
        </div>
      </div>
    </div>
  );
}
