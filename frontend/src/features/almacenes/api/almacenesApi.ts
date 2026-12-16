import type {
  Almacen,
  AlmacenPayload,
  AlmacenesListParams,
} from '@/features/almacenes/types/almacen.types';
import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';

export const almacenesApi = {
  async list({
    page,
    search,
    id_sucursal,
    incluir_inactivos = true,
    signal,
  }: AlmacenesListParams): Promise<PaginatedResponse<Almacen>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) params.search = search.trim();
    if (id_sucursal) params.id_sucursal = id_sucursal;
    if (incluir_inactivos) params.incluir_inactivos = 'true';

    const { data } = await axiosClient.get<PaginatedResponse<Almacen>>(
      '/almacenes/',
      { params, signal },
    );
    return data;
  },

  async create(payload: AlmacenPayload): Promise<Almacen> {
    const { data } = await axiosClient.post<Almacen>('/almacenes/', payload);
    return data;
  },

  async update(id: number, payload: AlmacenPayload): Promise<Almacen> {
    const { data } = await axiosClient.patch<Almacen>(
      `/almacenes/${id}/`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/almacenes/${id}/`);
  },

  async reactivar(id: number): Promise<void> {
    await axiosClient.patch(`/almacenes/${id}/reactivar/`, {});
  },
};
