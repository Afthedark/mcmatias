export interface Producto {
  id_producto: number;
  nombre_producto: string;
  descripcion: string | null;
  codigo_barras: string | null;
  id_categoria: number | null;
  nombre_categoria: string | null;
  precio: string | number;
  precio_compra: string | number;
  foto_producto: string | null;
  stock_ilimitado: boolean;
  stock_sucursal: number;
  activo: boolean;
}

export interface SucursalOption {
  id_sucursal: number;
  nombre: string;
  activo: boolean;
}

export interface CategoriaOption {
  id_categoria: number;
  nombre_categoria: string;
  tipo: 'producto' | 'servicio';
  activo: boolean;
}

export interface ProductoStockBranchDetail {
  sucursal: string;
  stock: number;
}

export interface ProductoStockDeleteError {
  error: string;
  razon?: string;
  stock_total?: number;
  detalle_sucursales?: ProductoStockBranchDetail[];
  sugerencia?: string;
}

export interface ProductosListParams {
  page: number;
  search?: string;
  incluirInactivos?: boolean;
  idSucursal?: number | null;
  signal?: AbortSignal;
}
