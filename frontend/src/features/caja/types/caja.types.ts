export type EstadoCaja = 'Abierta' | 'Cerrada';

export interface CajaInicio {
  id_caja: number;
  id_sucursal: number;
  nombre_sucursal: string;
  id_usuario: number;
  nombre_usuario: string;
  fecha_jornada: string;
  hora_apertura: string;
  monto_inicial: string | number;
  monto_inicial_qr?: string | number;
  monto_inicial_transferencia?: string | number;
  observaciones: string | null;
  estado: EstadoCaja;
  fecha_cierre: string | null;
  monto_cierre: string | number | null;
  ventas_efectivo: string | number;
  ventas_qr: string | number;
  servicios_efectivo: string | number;
  servicios_qr: string | number;
  egresos_efectivo: string | number;
  egresos_qr: string | number;
  ingresos_efectivo?: string | number;
  ingresos_qr?: string | number;
  monto_esperado: string | number | null;
  diferencia: string | number | null;
}

export interface CajaArqueoResumen {
  monto_inicial: number;
  monto_inicial_qr?: number;
  monto_inicial_transferencia?: number;
  total_inicial_global?: number;
  ventas_efectivo: number;
  ventas_qr: number;
  servicios_efectivo: number;
  servicios_qr: number;
  egresos_efectivo: number;
  egresos_qr: number;
  ingresos_efectivo?: number;
  ingresos_qr?: number;
  efectivo_esperado: number;
  total_qr: number;
  cantidad_ventas: number;
  cantidad_servicios: number;
  cantidad_egresos: number;
  cantidad_ingresos?: number;
}

export interface CajaEstadoActual {
  abierta: boolean;
  caja: CajaInicio | null;
  resumen: CajaArqueoResumen | null;
}

export interface CajaInicioCreatePayload {
  monto_inicial: number;
  monto_inicial_qr?: number;
  monto_inicial_transferencia?: number;
  observaciones?: string;
  id_sucursal?: number;
}

export interface CajaCerrarPayload {
  monto_cierre: number;
  observaciones?: string;
}

export interface CajaListParams {
  page: number;
  search?: string;
  id_sucursal?: number;
  signal?: AbortSignal;
}

export type EgresoCategoria =
  | 'Insumos/Repuestos'
  | 'Gastos Operativos'
  | 'Proveedores'
  | 'Servicios Básicos'
  | 'Transporte'
  | 'Retiro de Caja'
  | 'Otros';

export type EgresoMetodoPago = 'Efectivo' | 'QR';

export interface EgresoCreatePayload {
  concepto: string;
  categoria: EgresoCategoria;
  monto: number;
  metodo_pago: EgresoMetodoPago;
  numero_comprobante?: string;
  nota: string;
  id_sucursal?: number;
}

export interface EgresoCaja {
  id_egreso: number;
  id_caja: number;
  id_sucursal: number;
  nombre_sucursal: string;
  id_usuario: number;
  nombre_usuario: string;
  fecha_egreso: string;
  concepto: string;
  categoria: EgresoCategoria;
  monto: string | number;
  metodo_pago: EgresoMetodoPago;
  numero_comprobante: string | null;
  nota: string;
  estado: 'Activo' | 'Anulado';
  motivo_anulacion: string | null;
  fecha_anulacion: string | null;
}

export type IngresoCategoria =
  | 'Devolución de Vuelto'
  | 'Cambio / Sencillo'
  | 'Reposición de Fondos'
  | 'Otros';

export interface IngresoCreatePayload {
  concepto: string;
  categoria: IngresoCategoria;
  monto: number;
  metodo_pago: EgresoMetodoPago;
  numero_comprobante?: string;
  nota: string;
  id_sucursal?: number;
}

export interface IngresoCaja {
  id_ingreso: number;
  id_caja: number;
  id_sucursal: number;
  nombre_sucursal: string;
  id_usuario: number;
  nombre_usuario: string;
  fecha_ingreso: string;
  concepto: string;
  categoria: IngresoCategoria;
  monto: string | number;
  metodo_pago: EgresoMetodoPago;
  numero_comprobante: string | null;
  nota: string;
  estado: 'Activo' | 'Anulado';
  motivo_anulacion: string | null;
  fecha_anulacion: string | null;
}
