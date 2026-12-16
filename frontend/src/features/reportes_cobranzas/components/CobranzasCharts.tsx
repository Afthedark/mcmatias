import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import type { ChartOptions } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import type { ReporteCobranzasResponse } from '@/features/reportes_cobranzas/types/cobranzas.types';
import { useTheme } from '@/shared/context/ThemeContext';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

interface CobranzasChartsProps {
  data: ReporteCobranzasResponse;
}

export function CobranzasCharts({ data }: CobranzasChartsProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';

  const barOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: textColor, boxWidth: 12 },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
    },
  };

  const doughnutOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: textColor, boxWidth: 12 },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Ingresos vs Egresos ({data.etiqueta_periodo})
          </h3>
        </div>
        <div className="h-72 p-5">
          <Bar
            options={barOptions}
            data={{
              labels: data.grafico_evolucion.labels,
              datasets: [
                {
                  label: 'Cobranzas (Bs)',
                  data: data.grafico_evolucion.ingresos,
                  backgroundColor: 'rgba(16, 185, 129, 0.78)',
                  borderRadius: 6,
                },
                {
                  label: 'Egresos (Bs)',
                  data: data.grafico_evolucion.egresos,
                  backgroundColor: 'rgba(244, 63, 94, 0.78)',
                  borderRadius: 6,
                },
              ],
            }}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Cobranzas por Método de Pago
          </h3>
        </div>
        <div className="h-72 p-5">
          <Doughnut
            options={doughnutOptions}
            data={{
              labels: data.grafico_metodos.labels,
              datasets: [
                {
                  data: data.grafico_metodos.data,
                  backgroundColor: [
                    'rgba(16, 185, 129, 0.85)',
                    'rgba(99, 102, 241, 0.85)',
                  ],
                  borderWidth: 0,
                },
              ],
            }}
          />
        </div>
      </div>
    </div>
  );
}
