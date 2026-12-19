export interface Sucursal {
  id_sucursal: number;
  nombre: string;
  direccion: string | null;
  numero_cel1: string | null;
  numero_cel2: string | null;
  activo: boolean;
}

export interface SucursalPayload {
  nombre: string;
  direccion: string;
  numero_cel1: string;
  numero_cel2: string;
  activo: boolean;
}

export interface SucursalesListParams {
  page: number;
  search?: string;
  incluirInactivas?: boolean;
  signal?: AbortSignal;
}
