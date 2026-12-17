export type QuickDatePreset = 'today' | 'month' | 'year';

export type ReportExportFormat = 'pdf' | 'excel';

export interface ChartSeries {
  labels: string[];
  data: number[];
}

export interface ReporteServiciosKpis {
  monto_entregado: number | string;
  transacciones_entregado: number;
  costo_repuesto_entregado?: number | string;
  utilidad_entregado?: number | string;
  utilidad_proyectada?: number | string;
  monto_para_retirar: number | string;
  transacciones_para_retirar: number;
  monto_en_reparacion: number | string;
  transacciones_en_reparacion: number;
}

export interface InsumoReporteItem {
  id_insumo?: number;
  nombre: string;
  costo: number | string;
}

export interface DetalleServicioReporte {
  id_servicio: number;
  numero_servicio: string;
  fecha_inicio: string;
  fecha_entrega: string | null;
  sucursal: string;
  cliente: string;
  dispositivo: string;
  estado: string;
  tecnico: string;
  insumos: InsumoReporteItem[];
  costo_repuesto: number | string;
  costo_estimado: number | string;
  utilidad: number | string;
}

export interface ReporteServiciosDashboardResponse {
  grafico_estado: ChartSeries;
  grafico_marca: ChartSeries;
  grafico_evolucion: ChartSeries;
  grafico_tecnicos: ChartSeries;
  grafico_hora: ChartSeries;
  kpis: ReporteServiciosKpis;
  detalle_servicios?: DetalleServicioReporte[];
}

export interface ReporteServiciosFilters {
  fechaDesde: string;
  fechaHasta: string;
  sucursalId: string;
}
