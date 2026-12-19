import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  Sucursal,
  SucursalesListParams,
  SucursalPayload,
} from '@/features/sucursales/types/sucursal.types';

export const sucursalesApi = {
  async list({
    page,
    search,
    incluirInactivas,
    signal,
  }: SucursalesListParams): Promise<PaginatedResponse<Sucursal>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (incluirInactivas) {
      params.incluir_inactivas = 'true';
    }
    const { data } = await axiosClient.get<PaginatedResponse<Sucursal>>(
      '/sucursales/',
      { params, signal },
    );
    return data;
  },

  async create(payload: SucursalPayload): Promise<Sucursal> {
    const { data } = await axiosClient.post<Sucursal>('/sucursales/', payload);
    return data;
  },

  async update(id: number, payload: SucursalPayload): Promise<Sucursal> {
    const { data } = await axiosClient.patch<Sucursal>(
      `/sucursales/${id}/`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/sucursales/${id}/`);
  },

  async reactivar(id: number): Promise<void> {
    await axiosClient.patch(`/sucursales/${id}/reactivar/`, {});
  },
};
