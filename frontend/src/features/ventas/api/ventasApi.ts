import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  ClienteOption,
  DetalleVenta,
  MetodoPago,
  NuevoClientePayload,
  ProductoVentaOption,
  SucursalVentaOption,
  Venta,
  VentasListParams,
} from '@/features/ventas/types/venta.types';

export const ventasApi = {
  async list({
    page,
    search,
    signal,
  }: VentasListParams): Promise<PaginatedResponse<Venta>> {
    const params: Record<string, string | number> = { page };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    const { data } = await axiosClient.get<PaginatedResponse<Venta>>(
      '/ventas/',
      { params, signal },
    );
    return data;
  },

  async getById(id: number): Promise<Venta> {
    const { data } = await axiosClient.get<Venta>(`/ventas/${id}/`);
    return data;
  },

  async getDetalles(idVenta: number): Promise<DetalleVenta[]> {
    const { data } = await axiosClient.get<PaginatedResponse<DetalleVenta>>(
      '/detalle_ventas/',
      { params: { id_venta: idVenta } },
    );
    return data.results ?? [];
  },

  async create(payload: {
    id_cliente: number;
    total_venta: number;
    tipo_pago: MetodoPago;
    monto_efectivo?: number;
    monto_qr?: number;
    id_sucursal?: number | null;
  }): Promise<Venta> {
    const body: Record<string, unknown> = {
      id_cliente: payload.id_cliente,
      total_venta: payload.total_venta,
      tipo_pago: payload.tipo_pago,
    };
    if (payload.monto_efectivo !== undefined) {
      body.monto_efectivo = payload.monto_efectivo;
    }
    if (payload.monto_qr !== undefined) {
      body.monto_qr = payload.monto_qr;
    }
    if (payload.id_sucursal) {
      body.id_sucursal = payload.id_sucursal;
    }
    const { data } = await axiosClient.post<Venta>('/ventas/', body);
    return data;
  },

  async createDetalle(payload: {
    id_venta: number;
    id_producto: number;
    cantidad: number;
    precio_venta: number;
  }): Promise<DetalleVenta> {
    const { data } = await axiosClient.post<DetalleVenta>(
      '/detalle_ventas/',
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/ventas/${id}/`);
  },

  async anular(id: number, motivoAnulacion: string): Promise<Venta> {
    const { data } = await axiosClient.patch<Venta>(`/ventas/${id}/anular/`, {
      motivo_anulacion: motivoAnulacion,
    });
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

  async createCliente(payload: NuevoClientePayload): Promise<ClienteOption> {
    const { data } = await axiosClient.post<ClienteOption>(
      '/clientes/',
      payload,
    );
    return data;
  },

  async searchProductos(
    search: string,
    options?: {
      soloConStock?: boolean;
      idSucursal?: number | null;
      signal?: AbortSignal;
    },
  ): Promise<ProductoVentaOption[]> {
    const params: Record<string, string | number> = {};
    if (search.trim()) {
      params.search = search.trim();
    }
    if (options?.soloConStock) {
      params.solo_con_stock = 'true';
    }
    if (options?.idSucursal) {
      params.id_sucursal = options.idSucursal;
    }
    const { data } = await axiosClient.get<
      PaginatedResponse<ProductoVentaOption>
    >('/productos/', { params, signal: options?.signal });
    return data.results ?? [];
  },

  async listSucursales(): Promise<SucursalVentaOption[]> {
    const { data } = await axiosClient.get<
      PaginatedResponse<SucursalVentaOption>
    >('/sucursales/');
    return (data.results ?? []).filter((s) => s.activo);
  },
};
