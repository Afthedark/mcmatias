import type {
  ReporteVentasDashboardResponse,
  ReporteVentasFilters,
  ReportExportFormat,
} from '@/features/reportes_ventas/types/reporteVentas.types';
import { axiosClient } from '@/shared/api/axiosClient';

function buildQueryParams(filters: ReporteVentasFilters) {
  const params: Record<string, string> = {
    fecha_desde: filters.fechaDesde,
    fecha_hasta: filters.fechaHasta,
  };
  if (filters.sucursalId) {
    params.id_sucursal = filters.sucursalId;
  }
  return params;
}

export const reportesVentasApi = {
  async getDashboard(
    filters: ReporteVentasFilters,
    signal?: AbortSignal,
  ): Promise<ReporteVentasDashboardResponse> {
    const { data } = await axiosClient.get<ReporteVentasDashboardResponse>(
      '/reportes/ventas/dashboard/',
      {
        params: buildQueryParams(filters),
        signal,
      },
    );
    return data;
  },

  async downloadFile(
    format: ReportExportFormat,
    filters: ReporteVentasFilters,
  ): Promise<void> {
    const endpoint =
      format === 'pdf' ? '/reportes/ventas/pdf/' : '/reportes/ventas/excel/';
    const extension = format === 'pdf' ? 'pdf' : 'xlsx';

    const response = await axiosClient.get<Blob>(endpoint, {
      params: buildQueryParams(filters),
      responseType: 'blob',
    });

    const blobUrl = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `ventas_reporte_${filters.fechaDesde}_${filters.fechaHasta}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },
};
