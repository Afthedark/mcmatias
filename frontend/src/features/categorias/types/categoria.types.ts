export type CategoriaTipo = 'producto' | 'servicio';

export interface Categoria {
  id_categoria: number;
  nombre_categoria: string;
  tipo: CategoriaTipo;
  activo: boolean;
}

export interface CategoriaPayload {
  nombre_categoria: string;
  tipo: CategoriaTipo;
}

export interface CategoriasListParams {
  tipo: CategoriaTipo;
  page: number;
  search?: string;
  incluirInactivas?: boolean;
  signal?: AbortSignal;
}
