export type QuickDatePreset = 'today' | 'month' | 'year';

export type ReportExportFormat = 'pdf' | 'excel';

export interface ChartSeries {
  labels: string[];
  data: number[];
  monto?: number[];
}

export interface GraficoDiasDataset {
  label: string;
  data: number[];
}

export interface ReporteVentasKpis {
  total_monto: number | string;
  total_transacciones: number;
  total_ganancia: number | string;
}

export interface ReporteVentasDashboardResponse {
  grafico_dias: {
    labels: string[];
    datasets: GraficoDiasDataset[];
  };
  grafico_pago: ChartSeries;
  grafico_productos: ChartSeries;
  grafico_hora: ChartSeries;
  grafico_vendedores: ChartSeries;
  grafico_estados: ChartSeries;
  kpis: ReporteVentasKpis;
}

export interface ReporteVentasFilters {
  fechaDesde: string;
  fechaHasta: string;
  sucursalId: string;
}
