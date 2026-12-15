import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  Cliente,
  ClientePayload,
  ClientesListParams,
} from '@/features/clientes/types/cliente.types';

export const clientesApi = {
  async list({
    page,
    search,
    incluirInactivos,
    signal,
  }: ClientesListParams): Promise<PaginatedResponse<Cliente>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (incluirInactivos) {
      params.incluir_inactivos = 'true';
    }
    const { data } = await axiosClient.get<PaginatedResponse<Cliente>>(
      '/clientes/',
      { params, signal },
    );
    return data;
  },

  async create(payload: ClientePayload): Promise<Cliente> {
    const { data } = await axiosClient.post<Cliente>('/clientes/', payload);
    return data;
  },

  async update(id: number, payload: ClientePayload): Promise<Cliente> {
    const { data } = await axiosClient.patch<Cliente>(
      `/clientes/${id}/`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/clientes/${id}/`);
  },

  async reactivar(id: number): Promise<void> {
    await axiosClient.patch(`/clientes/${id}/reactivar/`, {});
  },
};
