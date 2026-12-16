export type QuickDatePreset = 'today' | 'month' | 'year';

export type ReportExportFormat = 'pdf' | 'excel';

export interface ChartSeries {
  labels: string[];
  data: number[];
}

export interface ReporteServiciosKpis {
  monto_entregado: number | string;
  transacciones_entregado: number;
  monto_para_retirar: number | string;
  transacciones_para_retirar: number;
  monto_en_reparacion: number | string;
  transacciones_en_reparacion: number;
}

export interface ReporteServiciosDashboardResponse {
  grafico_estado: ChartSeries;
  grafico_marca: ChartSeries;
  grafico_evolucion: ChartSeries;
  grafico_tecnicos: ChartSeries;
  grafico_hora: ChartSeries;
  kpis: ReporteServiciosKpis;
}

export interface ReporteServiciosFilters {
  fechaDesde: string;
  fechaHasta: string;
  sucursalId: string;
}
