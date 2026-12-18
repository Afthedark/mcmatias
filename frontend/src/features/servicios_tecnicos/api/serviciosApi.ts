import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  CategoriaServicioOption,
  CobrarSaldoPayload,
  ServiciosListParams,
  ServicioTecnico,
  TecnicoOption,
} from '@/features/servicios_tecnicos/types/servicio.types';
import type { ClienteOption } from '@/features/ventas/types/venta.types';

export const serviciosApi = {
  async list({
    page,
    search,
    estado,
    idTecnicoAsignado,
    signal,
  }: ServiciosListParams): Promise<PaginatedResponse<ServicioTecnico>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (estado) {
      params.estado = estado;
    }
    if (idTecnicoAsignado) {
      params.id_tecnico_asignado = idTecnicoAsignado;
    }
    const { data } = await axiosClient.get<PaginatedResponse<ServicioTecnico>>(
      '/servicios_tecnicos/',
      { params, signal },
    );
    return data;
  },

  async getById(id: number): Promise<ServicioTecnico> {
    const { data } = await axiosClient.get<ServicioTecnico>(
      `/servicios_tecnicos/${id}/`,
    );
    return data;
  },

  async create(formData: FormData): Promise<ServicioTecnico> {
    const { data } = await axiosClient.post<ServicioTecnico>(
      '/servicios_tecnicos/',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  async update(id: number, formData: FormData): Promise<ServicioTecnico> {
    const { data } = await axiosClient.patch<ServicioTecnico>(
      `/servicios_tecnicos/${id}/`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  async anular(id: number, motivoAnulacion: string): Promise<void> {
    await axiosClient.patch(`/servicios_tecnicos/${id}/anular/`, {
      motivo_anulacion: motivoAnulacion,
    });
  },

  async cambiarEstado(
    id: number,
    estado: string,
  ): Promise<ServicioTecnico> {
    const { data } = await axiosClient.patch<ServicioTecnico>(
      `/servicios_tecnicos/${id}/cambiar_estado/`,
      { estado },
    );
    return data;
  },

  async cobrarSaldo(
    id: number,
    payload: CobrarSaldoPayload,
  ): Promise<ServicioTecnico> {
    const { data } = await axiosClient.post<ServicioTecnico>(
      `/servicios_tecnicos/${id}/cobrar_saldo/`,
      payload,
    );
    return data;
  },

  async searchClientes(
    search: string,
    signal?: AbortSignal,
  ): Promise<ClienteOption[]> {
    const { data } = await axiosClient.get<PaginatedResponse<ClienteOption>>(
      '/clientes/',
      { params: { search: search.trim() }, signal },
    );
    return data.results ?? [];
  },

  async searchCategorias(
    search = '',
    signal?: AbortSignal,
  ): Promise<CategoriaServicioOption[]> {
    const params: Record<string, string> = { tipo: 'servicio' };
    if (search.trim()) {
      params.search = search.trim();
    }
    const { data } = await axiosClient.get<
      PaginatedResponse<CategoriaServicioOption>
    >('/categorias/', { params, signal });
    return data.results ?? [];
  },

  async listTecnicos(): Promise<TecnicoOption[]> {
    const { data } = await axiosClient.get<PaginatedResponse<TecnicoOption>>(
      '/usuarios/',
    );
    const rolesTecnicos = [3, 5];
    return (data.results ?? []).filter(
      (u) => u.activo && rolesTecnicos.includes(u.numero_rol),
    );
  },
};
