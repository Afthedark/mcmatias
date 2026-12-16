import {
  ArcElement,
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
import { Clock, Trophy } from 'lucide-react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import type { ReporteServiciosDashboardResponse } from '@/features/reportes_servicios/types/reporteServicios.types';
import { useTheme } from '@/shared/context/ThemeContext';

ChartJS.register(
  ArcElement,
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

interface ReporteServiciosChartsProps {
  data: ReporteServiciosDashboardResponse;
}

export function ReporteServiciosCharts({ data }: ReporteServiciosChartsProps) {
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

  const horizontalBarOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
      y: {
        ticks: { color: textColor },
        grid: { display: false },
      },
    },
  };

  const lineEvolucionOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { ...commonLegend },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
    },
  };

  const tecnicosOptions: ChartOptions<'bar'> = {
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
        title: { display: true, text: 'Cantidad', color: textColor },
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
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
        title: {
          display: true,
          text: 'Cantidad de Servicios',
          color: textColor,
        },
        ticks: { color: textColor, stepSize: 1 },
        grid: { color: gridColor },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Primera fila: 3 gráficos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Por Estado
            </h3>
          </div>
          <div className="h-72 p-5">
            <Doughnut
              options={doughnutOptions}
              data={{
                labels: data.grafico_estado.labels,
                datasets: [
                  {
                    data: data.grafico_estado.data,
                    backgroundColor: [
                      '#f59e0b',
                      '#10b981',
                      '#ef4444',
                      '#06b6d4',
                      '#64748b',
                    ],
                    borderWidth: 0,
                  },
                ],
              }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Marcas Más Comunes (Top 5)
            </h3>
          </div>
          <div className="h-72 p-5">
            <Bar
              options={horizontalBarOptions}
              data={{
                labels: data.grafico_marca.labels,
                datasets: [
                  {
                    label: 'Cantidad',
                    data: data.grafico_marca.data,
                    backgroundColor: 'rgba(59, 130, 246, 0.78)',
                    borderRadius: 6,
                  },
                ],
              }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Evolución Diaria
            </h3>
          </div>
          <div className="h-72 p-5">
            <Line
              options={lineEvolucionOptions}
              data={{
                labels: data.grafico_evolucion.labels,
                datasets: [
                  {
                    label: 'Recepciones por Día',
                    data: data.grafico_evolucion.data,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.15)',
                    tension: 0.35,
                    fill: true,
                  },
                ],
              }}
            />
          </div>
        </div>
      </div>

      {/* Segunda fila: 2 gráficos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <Trophy className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Racha de Técnicos - Top 10 (Servicios Entregados)
            </h3>
          </div>
          <div className="h-72 p-5">
            <Bar
              options={tecnicosOptions}
              data={{
                labels: data.grafico_tecnicos.labels,
                datasets: [
                  {
                    label: 'Servicios Entregados',
                    data: data.grafico_tecnicos.data,
                    backgroundColor: 'rgba(16, 185, 129, 0.78)',
                    borderColor: 'rgba(16, 185, 129, 1)',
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
            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Distribución por Hora del Día
            </h3>
          </div>
          <div className="h-72 p-5">
            <Line
              options={horaOptions}
              data={{
                labels: data.grafico_hora.labels,
                datasets: [
                  {
                    label: 'Servicios por Hora',
                    data: data.grafico_hora.data,
                    backgroundColor: 'rgba(245, 158, 11, 0.22)',
                    borderColor: '#f59e0b',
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
    </div>
  );
}
