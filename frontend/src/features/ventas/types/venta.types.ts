export type MetodoPago = 'Efectivo' | 'QR' | 'Mixto';
export type EstadoVenta = 'Completada' | 'Anulada';
export type FormatoBoleta = 'ticket' | 'a4' | 'panoramica';

export interface Venta {
  id_venta: number;
  numero_boleta: string;
  id_cliente: number | null;
  nombre_cliente: string | null;
  id_usuario: number;
  nombre_usuario: string | null;
  id_sucursal: number;
  nombre_sucursal: string | null;
  direccion_sucursal: string | null;
  cel1_sucursal: string | null;
  cel2_sucursal: string | null;
  fecha_venta: string;
  total_venta: string | number;
  tipo_pago: MetodoPago | string;
  monto_efectivo: string | number | null;
  monto_qr: string | number | null;
  estado: EstadoVenta | string;
  motivo_anulacion: string | null;
  fecha_anulacion: string | null;
}

export interface DetalleVenta {
  id_detalle_venta: number;
  id_venta: number;
  id_producto: number;
  nombre_producto: string | null;
  cantidad: number;
  precio_venta: string | number;
  costo_unitario: string | number;
}

export interface ClienteOption {
  id_cliente: number;
  nombre_apellido: string;
  cedula_identidad: string | null;
  celular: string | null;
  otro_numero_celular: string | null;
}

export interface NuevoClientePayload {
  nombre_apellido: string;
  cedula_identidad: string;
  celular: string;
  otro_numero_celular: string;
}

export interface ProductoVentaOption {
  id_producto: number;
  nombre_producto: string;
  codigo_barras: string | null;
  precio: string | number;
  foto_producto: string | null;
  stock_ilimitado: boolean;
  stock_sucursal: number;
}

export interface SucursalVentaOption {
  id_sucursal: number;
  nombre: string;
  activo: boolean;
}

export interface CarritoItem {
  id_producto: number;
  nombre_producto: string;
  precio: number;
  cantidad: number;
  stock_disponible: number;
  stock_ilimitado: boolean;
}

export interface VentasListParams {
  page: number;
  search?: string;
  signal?: AbortSignal;
}
