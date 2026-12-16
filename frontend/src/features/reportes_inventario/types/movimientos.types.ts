export type TipoMovimientoInventario =
  | 'Ingreso'
  | 'Cambio de Almacén (Salida)'
  | 'Cambio de Almacén (Entrada)'
  | 'Ajuste'
  | 'Venta'
  | 'Anulación Venta';

export type OperacionInventarioModo = 'ingreso' | 'ajuste' | 'transferencia';

export type ReportExportFormat = 'pdf' | 'excel';

export interface MovimientoInventarioItem {
  id_movimiento: number;
  id_producto: number;
  nombre_producto: string;
  codigo_barras: string | null;
  id_sucursal: number;
  nombre_sucursal: string;
  id_sucursal_destino: number | null;
  nombre_sucursal_destino: string | null;
  id_almacen: number | null;
  nombre_almacen: string | null;
  id_almacen_destino: number | null;
  nombre_almacen_destino: string | null;
  id_usuario: number;
  nombre_usuario: string;
  tipo_movimiento: TipoMovimientoInventario;
  cantidad: number;
  stock_anterior: number;
  stock_nuevo: number;
  motivo: string;
  referencia: string | null;
  fecha_movimiento: string;
}

export interface MovimientosResumen {
  ingresos: number;
  cambios_almacen: number;
  ajustes: number;
  ventas: number;
  total_movimientos: number;
}

export interface MovimientosFilters {
  fechaDesde: string;
  fechaHasta: string;
  tipoMovimiento: string;
  sucursalId: string;
}

export interface RegistrarIngresoPayload {
  id_producto: number;
  cantidad: number;
  motivo: string;
  referencia?: string;
  id_sucursal?: number;
  id_almacen?: number;
}

export interface AjustarInventarioPayload {
  id_producto: number;
  nueva_cantidad: number;
  motivo: string;
  referencia?: string;
  id_sucursal?: number;
  id_almacen?: number;
}

export interface TransferirAlmacenPayload {
  id_producto: number;
  cantidad: number;
  id_almacen_origen: number;
  id_almacen_destino: number;
  motivo: string;
  referencia?: string;
}
