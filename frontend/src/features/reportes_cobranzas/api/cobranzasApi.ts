import type {
  CobranzasFilters,
  ReporteCobranzasResponse,
  ReportExportFormat,
} from '@/features/reportes_cobranzas/types/cobranzas.types';
import { axiosClient } from '@/shared/api/axiosClient';

function buildParams(filters: CobranzasFilters): Record<string, string> {
  const params: Record<string, string> = {
    fecha_desde: filters.fechaDesde,
    fecha_hasta: filters.fechaHasta,
  };
  if (filters.sucursalId) {
    params.id_sucursal = filters.sucursalId;
  }
  return params;
}

export const cobranzasApi = {
  async getDashboard(
    filters: CobranzasFilters,
    signal?: AbortSignal,
  ): Promise<ReporteCobranzasResponse> {
    const { data } = await axiosClient.get<ReporteCobranzasResponse>(
      '/reportes/cobranzas/dashboard/',
      {
        params: buildParams(filters),
        signal,
      },
    );
    return data;
  },

  async downloadFile(
    format: ReportExportFormat,
    filters: CobranzasFilters,
  ): Promise<void> {
    const endpoint =
      format === 'pdf'
        ? '/reportes/cobranzas/pdf/'
        : '/reportes/cobranzas/excel/';
    const extension = format === 'pdf' ? 'pdf' : 'xlsx';

    const response = await axiosClient.get<Blob>(endpoint, {
      params: buildParams(filters),
      responseType: 'blob',
    });

    const blobUrl = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `cobranzas_${filters.fechaDesde}_${filters.fechaHasta}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },
};
