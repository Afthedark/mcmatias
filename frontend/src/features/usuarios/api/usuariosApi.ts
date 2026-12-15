import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  RolItem,
  SucursalRef,
  Usuario,
  UsuarioPayload,
  UsuariosListParams,
} from '@/features/usuarios/types/usuario.types';

export const usuariosApi = {
  async list({
    page,
    search,
    signal,
  }: UsuariosListParams): Promise<PaginatedResponse<Usuario>> {
    const params: Record<string, string | number> = {
      page,
      incluir_inactivos: 'true',
    };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    const { data } = await axiosClient.get<PaginatedResponse<Usuario>>(
      '/usuarios/',
      { params, signal },
    );
    return data;
  },

  async create(payload: UsuarioPayload): Promise<Usuario> {
    const { data } = await axiosClient.post<Usuario>('/usuarios/', payload);
    return data;
  },

  async update(id: number, payload: UsuarioPayload): Promise<Usuario> {
    const { data } = await axiosClient.patch<Usuario>(
      `/usuarios/${id}/`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/usuarios/${id}/`);
  },

  async reactivar(id: number): Promise<void> {
    await axiosClient.patch(`/usuarios/${id}/reactivar/`, {});
  },

  async listRoles(): Promise<RolItem[]> {
    const { data } = await axiosClient.get<PaginatedResponse<RolItem>>(
      '/roles/',
    );
    return data.results ?? [];
  },

  async listSucursales(): Promise<SucursalRef[]> {
    const { data } = await axiosClient.get<PaginatedResponse<SucursalRef>>(
      '/sucursales/',
    );
    return data.results ?? [];
  },
};
