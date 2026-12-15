export interface Usuario {
  id_usuario: number;
  nombre_apellido: string;
  correo_electronico: string;
  id_rol: number;
  numero_rol: number;
  id_sucursal: number;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

export interface RolItem {
  id_rol: number;
  nombre_rol: string;
  numero_rol: number;
}

export interface SucursalRef {
  id_sucursal: number;
  nombre: string;
  activo: boolean;
}

export interface UsuarioPayload {
  nombre_apellido: string;
  correo_electronico: string;
  id_rol: number;
  id_sucursal: number;
  activo: boolean;
  password?: string;
}

export interface UsuariosListParams {
  page: number;
  search?: string;
  signal?: AbortSignal;
}
