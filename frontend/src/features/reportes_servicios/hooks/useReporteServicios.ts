import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '@/features/auth/context/AuthContext';
import { reportesServiciosApi } from '@/features/reportes_servicios/api/reportesServiciosApi';
import type {
  QuickDatePreset,
  ReporteServiciosDashboardResponse,
  ReporteServiciosFilters,
  ReportExportFormat,
} from '@/features/reportes_servicios/types/reporteServicios.types';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import { showToast } from '@/shared/utils/alerts';

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPresetRange(preset: QuickDatePreset): {
  fechaDesde: string;
  fechaHasta: string;
} {
  const now = new Date();
  if (preset === 'today') {
    const today = formatLocalDate(now);
    return { fechaDesde: today, fechaHasta: today };
  }
  if (preset === 'year') {
    return {
      fechaDesde: formatLocalDate(new Date(now.getFullYear(), 0, 1)),
      fechaHasta: formatLocalDate(new Date(now.getFullYear(), 11, 31)),
    };
  }
  return {
    fechaDesde: formatLocalDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    fechaHasta: formatLocalDate(
      new Date(now.getFullYear(), now.getMonth() + 1, 0),
    ),
  };
}

export function useReporteServicios() {
  const { user } = useAuth();
  const canFilterSucursal = canPerformAction(
    user?.numero_rol,
    'ver_filtro_sucursal',
  );

  const initialRange = getPresetRange('month');

  const [activePreset, setActivePreset] = useState<QuickDatePreset | null>(
    'month',
  );
  const [filters, setFilters] = useState<ReporteServiciosFilters>({
    fechaDesde: initialRange.fechaDesde,
    fechaHasta: initialRange.fechaHasta,
    sucursalId: '',
  });
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [data, setData] = useState<ReporteServiciosDashboardResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [downloadingFormat, setDownloadingFormat] =
    useState<ReportExportFormat | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchReport = useCallback(async (targetFilters: ReporteServiciosFilters) => {
    if (!targetFilters.fechaDesde || !targetFilters.fechaHasta) {
      showToast('Por favor seleccione un rango de fechas', 'warning');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const response = await reportesServiciosApi.getDashboard(
        targetFilters,
        controller.signal,
      );
      setData(response);
    } catch (err) {
      if (err instanceof AxiosError && err.code === 'ERR_CANCELED') {
        return;
      }
      showToast('Error al cargar datos del reporte', 'error');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchReport({
      fechaDesde: initialRange.fechaDesde,
      fechaHasta: initialRange.fechaHasta,
      sucursalId: '',
    });

    return () => {
      abortRef.current?.abort();
    };
    // Carga inicial al montar con el mes actual
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!canFilterSucursal) return;
    let active = true;

    sucursalesApi
      .list({ page: 1 })
      .then((res) => {
        if (active) {
          setSucursales(res.results);
        }
      })
      .catch(() => {
        // Silencioso si no hay sucursales adicionales
      });

    return () => {
      active = false;
    };
  }, [canFilterSucursal]);

  const applyPreset = (preset: QuickDatePreset) => {
    const range = getPresetRange(preset);
    const nextFilters: ReporteServiciosFilters = {
      ...filters,
      fechaDesde: range.fechaDesde,
      fechaHasta: range.fechaHasta,
    };
    setActivePreset(preset);
    setFilters(nextFilters);
    void fetchReport(nextFilters);
  };

  const updateFechaDesde = (fechaDesde: string) => {
    setActivePreset(null);
    setFilters((prev) => ({ ...prev, fechaDesde }));
  };

  const updateFechaHasta = (fechaHasta: string) => {
    setActivePreset(null);
    setFilters((prev) => ({ ...prev, fechaHasta }));
  };

  const updateSucursalId = (sucursalId: string) => {
    setFilters((prev) => ({ ...prev, sucursalId }));
  };

  const refresh = () => {
    void fetchReport(filters);
  };

  const downloadReport = async (format: ReportExportFormat) => {
    if (!filters.fechaDesde || !filters.fechaHasta) {
      showToast('Seleccione un rango de fechas para exportar', 'warning');
      return;
    }

    setDownloadingFormat(format);
    showToast('Generando reporte...', 'info');
    try {
      await reportesServiciosApi.downloadFile(format, filters);
      showToast('Descarga iniciada', 'success');
    } catch {
      showToast('Error al descargar el reporte', 'error');
    } finally {
      setDownloadingFormat(null);
    }
  };

  return {
    canFilterSucursal,
    sucursales,
    filters,
    activePreset,
    data,
    loading,
    downloadingFormat,
    applyPreset,
    updateFechaDesde,
    updateFechaHasta,
    updateSucursalId,
    refresh,
    downloadReport,
  };
}
