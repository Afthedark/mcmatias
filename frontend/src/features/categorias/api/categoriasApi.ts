import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  Categoria,
  CategoriaPayload,
  CategoriasListParams,
} from '@/features/categorias/types/categoria.types';

export const categoriasApi = {
  async list({
    tipo,
    page,
    search,
    incluirInactivas,
    signal,
  }: CategoriasListParams): Promise<PaginatedResponse<Categoria>> {
    const params: Record<string, string | number> = { tipo, page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (incluirInactivas) {
      params.incluir_inactivas = 'true';
    }

    const { data } = await axiosClient.get<PaginatedResponse<Categoria>>(
      '/categorias/',
      { params, signal },
    );
    return data;
  },

  async create(payload: CategoriaPayload): Promise<Categoria> {
    const { data } = await axiosClient.post<Categoria>('/categorias/', payload);
    return data;
  },

  async update(id: number, payload: CategoriaPayload): Promise<Categoria> {
    const { data } = await axiosClient.patch<Categoria>(
      `/categorias/${id}/`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/categorias/${id}/`);
  },

  async reactivar(id: number): Promise<void> {
    await axiosClient.patch(`/categorias/${id}/reactivar/`, {});
  },
};
