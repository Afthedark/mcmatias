export interface Almacen {
  id_almacen: number;
  nombre: string;
  ubicacion: string | null;
  id_sucursal: number;
  nombre_sucursal: string;
  es_principal: boolean;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

export interface AlmacenPayload {
  nombre: string;
  ubicacion?: string;
  id_sucursal?: number;
  es_principal?: boolean;
}

export interface AlmacenesListParams {
  page: number;
  search?: string;
  id_sucursal?: number;
  incluir_inactivos?: boolean;
  signal?: AbortSignal;
}
