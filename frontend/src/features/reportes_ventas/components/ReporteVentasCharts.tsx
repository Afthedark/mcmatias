import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { CheckCircle2, Clock, Package, Users } from 'lucide-react';
import { Bar, Chart, Doughnut, Line } from 'react-chartjs-2';
import type { ReporteVentasDashboardResponse } from '@/features/reportes_ventas/types/reporteVentas.types';
import { useTheme } from '@/shared/context/ThemeContext';

ChartJS.register(
  ArcElement,
  BarController,
  LineController,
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

interface ReporteVentasChartsProps {
  data: ReporteVentasDashboardResponse;
}

export function ReporteVentasCharts({ data }: ReporteVentasChartsProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';

  const commonLegend = {
    labels: {
      color: textColor,
      boxWidth: 12,
    },
  };

  const mixedData: ChartData<'bar' | 'line', number[], string> = {
    labels: data.grafico_dias.labels,
    datasets: [
      {
        type: 'bar',
        label: 'Monto de Ventas (Bs)',
        data: data.grafico_dias.datasets[0]?.data ?? [],
        backgroundColor: 'rgba(59, 130, 246, 0.65)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
        borderRadius: 5,
        yAxisID: 'y',
        order: 2,
      },
      {
        type: 'line',
        label: 'Ganancia (Bs)',
        data: data.grafico_dias.datasets[1]?.data ?? [],
        backgroundColor: 'rgba(16, 185, 129, 0.25)',
        borderColor: '#10b981',
        borderWidth: 2,
        tension: 0.35,
        yAxisID: 'y',
        order: 1,
      },
      {
        type: 'line',
        label: 'Cantidad de Ventas',
        data: data.grafico_dias.datasets[2]?.data ?? [],
        backgroundColor: 'rgba(249, 115, 22, 0.45)',
        borderColor: '#f97316',
        borderWidth: 2,
        tension: 0.3,
        yAxisID: 'y1',
        order: 3,
      },
    ],
  };

  const mixedOptions: ChartOptions<'bar' | 'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { ...commonLegend },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { display: false },
      },
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: { display: true, text: 'Monto (Bs)', color: textColor },
        beginAtZero: true,
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: { display: true, text: 'Cantidad', color: textColor },
        beginAtZero: true,
        ticks: { color: textColor, stepSize: 1 },
        grid: { drawOnChartArea: false },
      },
    },
  };

  const doughnutOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        ...commonLegend,
      },
    },
  };

  const productosOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        beginAtZero: true,
        title: { display: true, text: 'Cantidad Vendida', color: textColor },
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
      y: {
        ticks: { color: textColor },
        grid: { display: false },
      },
    },
  };

  const horaOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        title: { display: true, text: 'Hora del Día', color: textColor },
        ticks: { color: textColor, maxRotation: 45 },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: 'Cantidad de Ventas', color: textColor },
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
    },
  };

  const vendedoresOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: 'Cantidad de Ventas', color: textColor },
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
    },
  };

  const estadoColors = data.grafico_estados.labels.map((label) =>
    label.toLowerCase() === 'completada'
      ? 'rgba(16, 185, 129, 0.8)'
      : 'rgba(239, 68, 68, 0.8)',
  );

  return (
    <div className="space-y-6">
      {/* Fila 1: Evolución (8 cols) + Métodos de Pago (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Evolución de Ventas
            </h3>
          </div>
          <div className="h-80 p-5">
            <Chart type="bar" data={mixedData} options={mixedOptions} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Métodos de Pago
            </h3>
          </div>
          <div className="h-80 p-5">
            <Doughnut
              options={doughnutOptions}
              data={{
                labels: data.grafico_pago.labels,
                datasets: [
                  {
                    data: data.grafico_pago.data,
                    backgroundColor: [
                      'rgba(16, 185, 129, 0.8)',
                      'rgba(139, 92, 246, 0.8)',
                      'rgba(245, 158, 11, 0.8)',
                    ],
                    borderWidth: 0,
                  },
                ],
              }}
            />
          </div>
        </div>
      </div>

      {/* Fila 2: Productos Más Vendidos + Distribución por Hora */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Productos Más Vendidos
            </h3>
          </div>
          <div className="h-80 p-5">
            {data.grafico_productos.labels.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Sin ventas de productos en este periodo
              </div>
            ) : (
              <Bar
                options={productosOptions}
                data={{
                  labels: data.grafico_productos.labels,
                  datasets: [
                    {
                      label: 'Cantidad Vendida',
                      data: data.grafico_productos.data,
                      backgroundColor: 'rgba(20, 184, 166, 0.78)',
                      borderColor: 'rgba(20, 184, 166, 1)',
                      borderWidth: 1,
                      borderRadius: 6,
                    },
                  ],
                }}
              />
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <Clock className="h-4 w-4 text-rose-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Distribución por Hora del Día
            </h3>
          </div>
          <div className="h-80 p-5">
            <Line
              options={horaOptions}
              data={{
                labels: data.grafico_hora.labels,
                datasets: [
                  {
                    label: 'Cantidad de Ventas',
                    data: data.grafico_hora.data,
                    backgroundColor: 'rgba(244, 63, 94, 0.2)',
                    borderColor: '#f43f5e',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                  },
                ],
              }}
            />
          </div>
        </div>
      </div>

      {/* Fila 3: Racha de Vendedores + Estado de Ventas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <Users className="h-4 w-4 text-purple-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Racha de Ventas - Top 10 Vendedores
            </h3>
          </div>
          <div className="h-72 p-5">
            <Bar
              options={vendedoresOptions}
              data={{
                labels: data.grafico_vendedores.labels,
                datasets: [
                  {
                    label: 'Ventas Realizadas',
                    data: data.grafico_vendedores.data,
                    backgroundColor: 'rgba(139, 92, 246, 0.78)',
                    borderColor: 'rgba(139, 92, 246, 1)',
                    borderWidth: 1,
                    borderRadius: 6,
                  },
                ],
              }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Estado de Ventas
            </h3>
          </div>
          <div className="h-72 p-5">
            <Doughnut
              options={doughnutOptions}
              data={{
                labels: data.grafico_estados.labels,
                datasets: [
                  {
                    data: data.grafico_estados.data,
                    backgroundColor: estadoColors,
                    borderWidth: 0,
                  },
                ],
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
