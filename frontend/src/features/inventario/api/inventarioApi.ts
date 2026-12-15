import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  InventarioItem,
  InventarioListParams,
  InventarioPayload,
  ProductoOption,
  SucursalOption,
} from '@/features/inventario/types/inventario.types';

export const inventarioApi = {
  async list({
    page,
    search,
    signal,
  }: InventarioListParams): Promise<PaginatedResponse<InventarioItem>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    const { data } = await axiosClient.get<PaginatedResponse<InventarioItem>>(
      '/inventario/',
      { params, signal },
    );
    return data;
  },

  async create(payload: InventarioPayload): Promise<InventarioItem> {
    const { data } = await axiosClient.post<InventarioItem>(
      '/inventario/',
      payload,
    );
    return data;
  },

  async update(
    id: number,
    payload: InventarioPayload,
  ): Promise<InventarioItem> {
    const { data } = await axiosClient.patch<InventarioItem>(
      `/inventario/${id}/`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/inventario/${id}/`);
  },

  async searchProductos(
    search = '',
    signal?: AbortSignal,
  ): Promise<ProductoOption[]> {
    const params: Record<string, string> = {};
    if (search.trim()) {
      params.search = search.trim();
    }
    const { data } = await axiosClient.get<PaginatedResponse<ProductoOption>>(
      '/productos/',
      { params, signal },
    );
    return data.results ?? [];
  },

  async listSucursales(): Promise<SucursalOption[]> {
    const { data } = await axiosClient.get<PaginatedResponse<SucursalOption>>(
      '/sucursales/',
    );
    return (data.results ?? []).filter((s) => s.activo);
  },
};
