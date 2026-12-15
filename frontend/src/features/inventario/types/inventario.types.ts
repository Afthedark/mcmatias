export interface InventarioItem {
  id_inventario: number;
  id_producto: number;
  nombre_producto: string;
  id_sucursal: number;
  nombre_sucursal: string;
  cantidad: number;
}

export interface InventarioPayload {
  id_producto: number;
  id_sucursal: number;
  cantidad: number;
}

export interface SucursalOption {
  id_sucursal: number;
  nombre: string;
  activo: boolean;
}

export interface ProductoOption {
  id_producto: number;
  nombre_producto: string;
  codigo_barras: string | null;
}

export interface InventarioListParams {
  page: number;
  search?: string;
  signal?: AbortSignal;
}
