import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  CategoriaOption,
  Producto,
  ProductosListParams,
  SucursalOption,
} from '@/features/productos/types/producto.types';

export const productosApi = {
  async list({
    page,
    search,
    incluirInactivos,
    idSucursal,
    signal,
  }: ProductosListParams): Promise<PaginatedResponse<Producto>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (incluirInactivos) {
      params.incluir_inactivos = 'true';
    }
    if (idSucursal) {
      params.id_sucursal = idSucursal;
    }

    const { data } = await axiosClient.get<PaginatedResponse<Producto>>(
      '/productos/',
      { params, signal },
    );
    return data;
  },

  async getById(id: number): Promise<Producto> {
    const { data } = await axiosClient.get<Producto>(`/productos/${id}/`);
    return data;
  },

  async create(formData: FormData): Promise<Producto> {
    const { data } = await axiosClient.post<Producto>('/productos/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async update(id: number, formData: FormData): Promise<Producto> {
    const { data } = await axiosClient.patch<Producto>(
      `/productos/${id}/`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/productos/${id}/`);
  },

  async reactivar(id: number): Promise<void> {
    await axiosClient.patch(`/productos/${id}/reactivar/`, {});
  },

  async ajustarStock(
    id: number,
    delta: number,
    idSucursal?: number | null,
  ): Promise<{ id_producto: number; id_sucursal: number; stock_sucursal: number }> {
    const payload: Record<string, number> = { delta };
    if (idSucursal) {
      payload.id_sucursal = idSucursal;
    }
    const { data } = await axiosClient.patch<{
      id_producto: number;
      id_sucursal: number;
      stock_sucursal: number;
    }>(`/productos/${id}/ajustar_stock/`, payload);
    return data;
  },

  async listSucursales(): Promise<SucursalOption[]> {
    const { data } = await axiosClient.get<PaginatedResponse<SucursalOption>>(
      '/sucursales/',
    );
    return (data.results ?? []).filter((s) => s.activo);
  },

  async searchCategorias(
    search = '',
    signal?: AbortSignal,
  ): Promise<CategoriaOption[]> {
    const params: Record<string, string> = { tipo: 'producto' };
    if (search.trim()) {
      params.search = search.trim();
    }
    const { data } = await axiosClient.get<PaginatedResponse<CategoriaOption>>(
      '/categorias/',
      { params, signal },
    );
    return data.results ?? [];
  },
};
