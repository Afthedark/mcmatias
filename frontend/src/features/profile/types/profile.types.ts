export interface UpdateProfilePayload {
  nombre_apellido: string;
  correo_electronico: string;
  password?: string;
  confirm_password?: string;
}

export interface SucursalDetail {
  id_sucursal: number;
  nombre: string;
  direccion: string | null;
  numero_cel1: string | null;
  numero_cel2: string | null;
  activo: boolean;
}

export interface UpdateSucursalPayload {
  nombre: string;
  direccion: string;
  numero_cel1: string;
  numero_cel2: string;
}
