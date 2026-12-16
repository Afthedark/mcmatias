export type CobranzasQuickRange = 'today' | 'month';

export type ReportExportFormat = 'pdf' | 'excel';

export interface CobranzasKpis {
  total_cobrado: number;
  cobrado_efectivo: number;
  cobrado_qr: number;
  total_egresos: number;
  egresos_efectivo: number;
  egresos_qr: number;
  saldo_neto: number;
  cantidad_cobranzas: number;
  cantidad_egresos: number;
}

export interface MovimientoCobranza {
  id: string;
  tipo: 'Venta' | 'Servicio Técnico';
  documento: string;
  fecha: string;
  cliente: string;
  usuario: string;
  sucursal: string;
  tipo_pago: string;
  monto_efectivo: number;
  monto_qr: number;
  total: number;
}

export interface MovimientoEgreso {
  id_egreso: number;
  id_caja: number;
  fecha: string;
  concepto: string;
  categoria: string;
  metodo_pago: 'Efectivo' | 'QR';
  monto: number;
  numero_comprobante: string;
  nota: string;
  usuario: string;
  sucursal: string;
  estado: 'Activo' | 'Anulado';
  motivo_anulacion: string;
}

export interface ReporteCobranzasResponse {
  periodo: string;
  etiqueta_periodo: string;
  nombre_sucursal: string;
  kpis: CobranzasKpis;
  grafico_evolucion: {
    labels: string[];
    ingresos: number[];
    egresos: number[];
  };
  grafico_metodos: {
    labels: string[];
    data: number[];
  };
  movimientos_cobranzas: MovimientoCobranza[];
  movimientos_egresos: MovimientoEgreso[];
}

export interface CobranzasFilters {
  fechaDesde: string;
  fechaHasta: string;
  sucursalId: string;
}
