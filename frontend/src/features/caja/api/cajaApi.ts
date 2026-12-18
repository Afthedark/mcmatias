import type {
  CajaCerrarPayload,
  CajaEstadoActual,
  CajaInicio,
  CajaInicioCreatePayload,
  CajaListParams,
  EgresoCaja,
  EgresoCreatePayload,
  IngresoCaja,
  IngresoCreatePayload,
} from '@/features/caja/types/caja.types';
import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';

export const cajaApi = {
  async list({
    page,
    search,
    id_sucursal,
    signal,
  }: CajaListParams): Promise<PaginatedResponse<CajaInicio>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (id_sucursal) {
      params.id_sucursal = id_sucursal;
    }
    const { data } = await axiosClient.get<PaginatedResponse<CajaInicio>>(
      '/caja_inicio/',
      { params, signal },
    );
    return data;
  },

  async getEstadoActual(
    idSucursal?: number,
    signal?: AbortSignal,
  ): Promise<CajaEstadoActual> {
    const params: Record<string, number> = {};
    if (idSucursal) {
      params.id_sucursal = idSucursal;
    }
    const { data } = await axiosClient.get<CajaEstadoActual>(
      '/caja_inicio/estado_actual/',
      { params, signal },
    );
    return data;
  },

  async abrirCaja(payload: CajaInicioCreatePayload): Promise<CajaInicio> {
    const { data } = await axiosClient.post<CajaInicio>(
      '/caja_inicio/',
      payload,
    );
    return data;
  },

  async cerrarCaja(
    idCaja: number,
    payload: CajaCerrarPayload,
  ): Promise<CajaInicio> {
    const { data } = await axiosClient.patch<CajaInicio>(
      `/caja_inicio/${idCaja}/cerrar/`,
      payload,
    );
    return data;
  },

  async createEgreso(payload: EgresoCreatePayload): Promise<EgresoCaja> {
    const { data } = await axiosClient.post<EgresoCaja>(
      '/egresos_caja/',
      payload,
    );
    return data;
  },

  async anularEgreso(
    idEgreso: number,
    motivo_anulacion: string,
  ): Promise<EgresoCaja> {
    const { data } = await axiosClient.patch<EgresoCaja>(
      `/egresos_caja/${idEgreso}/anular/`,
      { motivo_anulacion },
    );
    return data;
  },

  async createIngreso(payload: IngresoCreatePayload): Promise<IngresoCaja> {
    const { data } = await axiosClient.post<IngresoCaja>(
      '/ingresos_caja/',
      payload,
    );
    return data;
  },

  async anularIngreso(
    idIngreso: number,
    motivo_anulacion: string,
  ): Promise<IngresoCaja> {
    const { data } = await axiosClient.patch<IngresoCaja>(
      `/ingresos_caja/${idIngreso}/anular/`,
      { motivo_anulacion },
    );
    return data;
  },
};
