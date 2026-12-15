export type ChartViewMode = 'day' | 'month';

export interface VentaItem {
  id_venta: number;
  numero_boleta: string;
  nombre_cliente: string | null;
  fecha_venta: string;
  total_venta: string | number;
  tipo_pago: 'Efectivo' | 'QR' | string;
  estado: 'Completada' | 'Anulada' | string;
}

export interface ServicioTecnicoItem {
  id_servicio: number;
  numero_servicio: string;
  nombre_cliente: string | null;
  marca_dispositivo: string | null;
  modelo_dispositivo: string | null;
  estado: 'En Reparación' | 'Para Retirar' | 'Entregado' | 'Anulado' | string;
  fecha_inicio: string;
}

export interface DashboardKpis {
  ventasMesCantidad: number;
  ventasMesMonto: number;
  totalProductos: number;
  totalClientes: number;
  totalServicios: number;
}

export interface DashboardData {
  kpis: DashboardKpis;
  ventas: VentaItem[];
  servicios: ServicioTecnicoItem[];
}
