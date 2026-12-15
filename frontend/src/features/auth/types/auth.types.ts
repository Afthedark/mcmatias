export interface LoginCredentials {
  correo_electronico: string;
  password: string;
}

export interface TokenResponse {
  access: string;
  refresh: string;
}

export interface UserProfile {
  id_usuario: number;
  nombre_apellido: string;
  correo_electronico: string;
  id_rol: number;
  nombre_rol: string;
  numero_rol: number;
  id_sucursal: number;
  nombre_sucursal: string;
}
