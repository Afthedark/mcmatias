export interface Cliente {
  id_cliente: number;
  nombre_apellido: string;
  cedula_identidad: string | null;
  celular: string | null;
  otro_numero_celular: string | null;
  correo_electronico: string | null;
  direccion: string | null;
  fecha_registro: string;
  activo: boolean;
}

export interface ClientePayload {
  nombre_apellido: string;
  cedula_identidad: string;
  celular: string;
  otro_numero_celular: string;
  correo_electronico: string;
  direccion: string;
}

export interface ClientesListParams {
  page: number;
  search?: string;
  incluirInactivos?: boolean;
  signal?: AbortSignal;
}
