export type EstadoServicio =
  | 'Recibido'
  | 'En Reparación'
  | 'Para Retirar'
  | 'Entregado'
  | 'Anulado';

export interface PagoServicioItem {
  id_pago: number;
  concepto: 'Adelanto' | 'Liquidación' | string;
  monto: string | number;
  tipo_pago: TipoPagoServicio | string;
  monto_efectivo: string | number;
  monto_qr: string | number;
  fecha_pago: string;
  estado: 'Activo' | 'Anulado' | string;
  nombre_usuario?: string | null;
}

export interface CobrarSaldoPayload {
  tipo_pago: TipoPagoServicio;
  monto_efectivo: number;
  monto_qr: number;
}

export type TipoPagoServicio = 'Efectivo' | 'QR' | 'Mixto';
export type VistaServicios = 'todos' | 'mios';
export type FormatoBoletaServicio = 'ticket' | 'a4' | 'panoramica';

export interface InsumoServicio {
  id_insumo?: number;
  nombre: string;
  costo: string | number;
}

export interface ServicioTecnico {
  id_servicio: number;
  numero_servicio: string;
  id_cliente: number;
  nombre_cliente: string | null;
  celular_cliente: string | null;
  id_usuario: number;
  nombre_usuario: string | null;
  id_sucursal: number;
  nombre_sucursal: string | null;
  direccion_sucursal: string | null;
  cel1_sucursal: string | null;
  cel2_sucursal: string | null;
  id_categoria: number | null;
  nombre_categoria: string | null;
  marca_dispositivo: string | null;
  modelo_dispositivo: string | null;
  descripcion_problema: string | null;
  costo_estimado: string | number | null;
  costo_repuesto?: string | number | null;
  utilidad?: string | number | null;
  insumos?: InsumoServicio[];
  pagos?: PagoServicioItem[];
  adelanto: string | number | null;
  saldo: string | number | null;
  tipo_pago: TipoPagoServicio | string;
  monto_efectivo: string | number | null;
  monto_qr: string | number | null;
  estado: EstadoServicio | string;
  fecha_inicio: string;
  fecha_entrega: string | null;
  id_tecnico_asignado: number | null;
  nombre_tecnico_asignado: string | null;
  foto_1: string | null;
  foto_2: string | null;
  foto_3: string | null;
  motivo_anulacion: string | null;
  fecha_anulacion: string | null;
}

export interface TecnicoOption {
  id_usuario: number;
  nombre_apellido: string;
  numero_rol: number;
  activo: boolean;
}

export interface CategoriaServicioOption {
  id_categoria: number;
  nombre_categoria: string;
  tipo: 'servicio' | 'producto';
}

export interface ServiciosListParams {
  page: number;
  search?: string;
  estado?: string;
  idTecnicoAsignado?: number | null;
  signal?: AbortSignal;
}
