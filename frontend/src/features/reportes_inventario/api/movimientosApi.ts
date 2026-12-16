import type {
  AjustarInventarioPayload,
  MovimientoInventarioItem,
  MovimientosFilters,
  MovimientosResumen,
  RegistrarIngresoPayload,
  ReportExportFormat,
  TransferirAlmacenPayload,
} from '@/features/reportes_inventario/types/movimientos.types';
import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';

function buildParams(
  filters: MovimientosFilters,
  search?: string,
  page?: number,
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (page) params.page = page;
  if (filters.fechaDesde) params.fecha_desde = filters.fechaDesde;
  if (filters.fechaHasta) params.fecha_hasta = filters.fechaHasta;
  if (filters.tipoMovimiento) params.tipo_movimiento = filters.tipoMovimiento;
  if (filters.sucursalId) params.id_sucursal = filters.sucursalId;
  if (search && search.trim()) params.search = search.trim();
  return params;
}

export const movimientosApi = {
  async list(
    page: number,
    filters: MovimientosFilters,
    search?: string,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<MovimientoInventarioItem>> {
    const { data } = await axiosClient.get<
      PaginatedResponse<MovimientoInventarioItem>
    >('/movimientos_inventario/', {
      params: buildParams(filters, search, page),
      signal,
    });
    return data;
  },

  async getResumen(
    filters: MovimientosFilters,
    search?: string,
    signal?: AbortSignal,
  ): Promise<MovimientosResumen> {
    const { data } = await axiosClient.get<MovimientosResumen>(
      '/movimientos_inventario/resumen/',
      {
        params: buildParams(filters, search),
        signal,
      },
    );
    return data;
  },

  async registrarIngreso(
    payload: RegistrarIngresoPayload,
  ): Promise<MovimientoInventarioItem> {
    const { data } = await axiosClient.post<MovimientoInventarioItem>(
      '/movimientos_inventario/registrar_ingreso/',
      payload,
    );
    return data;
  },

  async ajustarInventario(
    payload: AjustarInventarioPayload,
  ): Promise<MovimientoInventarioItem> {
    const { data } = await axiosClient.post<MovimientoInventarioItem>(
      '/movimientos_inventario/ajustar_inventario/',
      payload,
    );
    return data;
  },

  async transferir(
    payload: TransferirAlmacenPayload,
  ): Promise<MovimientoInventarioItem> {
    const { data } = await axiosClient.post<MovimientoInventarioItem>(
      '/movimientos_inventario/transferir/',
      payload,
    );
    return data;
  },

  async downloadFile(
    format: ReportExportFormat,
    filters: MovimientosFilters,
    search?: string,
  ): Promise<void> {
    const endpoint =
      format === 'pdf'
        ? '/reportes/inventario/pdf/'
        : '/reportes/inventario/excel/';
    const extension = format === 'pdf' ? 'pdf' : 'xlsx';

    const response = await axiosClient.get<Blob>(endpoint, {
      params: buildParams(filters, search),
      responseType: 'blob',
    });

    const blobUrl = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `kardex_inventario_${filters.fechaDesde}_${filters.fechaHasta}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },
};
