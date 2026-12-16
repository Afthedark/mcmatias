import type {
  ReporteServiciosDashboardResponse,
  ReporteServiciosFilters,
  ReportExportFormat,
} from '@/features/reportes_servicios/types/reporteServicios.types';
import { axiosClient } from '@/shared/api/axiosClient';

function buildQueryParams(filters: ReporteServiciosFilters) {
  const params: Record<string, string> = {
    fecha_desde: filters.fechaDesde,
    fecha_hasta: filters.fechaHasta,
  };
  if (filters.sucursalId) {
    params.id_sucursal = filters.sucursalId;
  }
  return params;
}

export const reportesServiciosApi = {
  async getDashboard(
    filters: ReporteServiciosFilters,
    signal?: AbortSignal,
  ): Promise<ReporteServiciosDashboardResponse> {
    const { data } = await axiosClient.get<ReporteServiciosDashboardResponse>(
      '/reportes/servicios/dashboard/',
      {
        params: buildQueryParams(filters),
        signal,
      },
    );
    return data;
  },

  async downloadFile(
    format: ReportExportFormat,
    filters: ReporteServiciosFilters,
  ): Promise<void> {
    const endpoint =
      format === 'pdf'
        ? '/reportes/servicios/pdf/'
        : '/reportes/servicios/excel/';
    const extension = format === 'pdf' ? 'pdf' : 'xlsx';

    const response = await axiosClient.get<Blob>(endpoint, {
      params: buildQueryParams(filters),
      responseType: 'blob',
    });

    const blobUrl = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `servicios_reporte_${filters.fechaDesde}_${filters.fechaHasta}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },
};
