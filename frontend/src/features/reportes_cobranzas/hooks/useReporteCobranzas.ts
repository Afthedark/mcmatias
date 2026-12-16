import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import Swal from 'sweetalert2';
import { useAuth } from '@/features/auth/context/AuthContext';
import { cajaApi } from '@/features/caja/api/cajaApi';
import { cobranzasApi } from '@/features/reportes_cobranzas/api/cobranzasApi';
import type {
  CobranzasFilters,
  CobranzasQuickRange,
  MovimientoEgreso,
  ReporteCobranzasResponse,
  ReportExportFormat,
} from '@/features/reportes_cobranzas/types/cobranzas.types';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRangeDates(preset: CobranzasQuickRange): {
  fechaDesde: string;
  fechaHasta: string;
} {
  const now = new Date();
  if (preset === 'today') {
    const today = formatLocalDate(now);
    return { fechaDesde: today, fechaHasta: today };
  }
  return {
    fechaDesde: formatLocalDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    fechaHasta: formatLocalDate(
      new Date(now.getFullYear(), now.getMonth() + 1, 0),
    ),
  };
}

export function useReporteCobranzas() {
  const { user } = useAuth();
  const canFilterSucursal = canPerformAction(
    user?.numero_rol,
    'ver_filtro_sucursal',
  );
  const canRegistrarEgreso = canPerformAction(
    user?.numero_rol,
    'registrar_egresos',
  );

  const initialToday = getRangeDates('today');
  const [quickRange, setQuickRange] = useState<CobranzasQuickRange | null>(
    'today',
  );
  const [filters, setFilters] = useState<CobranzasFilters>({
    fechaDesde: initialToday.fechaDesde,
    fechaHasta: initialToday.fechaHasta,
    sucursalId: '',
  });

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [data, setData] = useState<ReporteCobranzasResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingFormat, setDownloadingFormat] =
    useState<ReportExportFormat | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchDashboard = useCallback(
    async (targetFilters: CobranzasFilters) => {
      if (!targetFilters.fechaDesde || !targetFilters.fechaHasta) {
        showToast('Selecciona el rango de fechas Desde y Hasta', 'warning');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const res = await cobranzasApi.getDashboard(
          targetFilters,
          controller.signal,
        );
        setData(res);
      } catch (err) {
        if (err instanceof AxiosError && err.code === 'ERR_CANCELED') return;
        showToast('Error al cargar reporte de cobranzas', 'error');
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    void fetchDashboard(filters);
    return () => abortRef.current?.abort();
    // Carga inicial del día al montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!canFilterSucursal) return;
    let active = true;
    sucursalesApi
      .list({ page: 1 })
      .then((res) => {
        if (active) setSucursales(res.results);
      })
      .catch(() => {
        // Silencioso
      });
    return () => {
      active = false;
    };
  }, [canFilterSucursal]);

  const applyQuickRange = (preset: CobranzasQuickRange) => {
    const range = getRangeDates(preset);
    const next: CobranzasFilters = {
      ...filters,
      fechaDesde: range.fechaDesde,
      fechaHasta: range.fechaHasta,
    };
    setQuickRange(preset);
    setFilters(next);
    void fetchDashboard(next);
  };

  const updateFilter = <K extends keyof CobranzasFilters>(
    key: K,
    value: CobranzasFilters[K],
  ) => {
    if (key === 'fechaDesde' || key === 'fechaHasta') {
      setQuickRange(null);
    }
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const refresh = () => {
    void fetchDashboard(filters);
  };

  const downloadReport = async (format: ReportExportFormat) => {
    setDownloadingFormat(format);
    showToast('Generando reporte de cobranzas...', 'info');
    try {
      await cobranzasApi.downloadFile(format, filters);
      showToast('Descarga iniciada', 'success');
    } catch {
      showToast('Error al descargar el reporte', 'error');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const anularEgreso = async (egreso: MovimientoEgreso) => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await Swal.fire({
      title: `Anular egreso #${egreso.id_egreso}`,
      text: `Concepto: ${egreso.concepto} (Bs ${egreso.monto.toFixed(2)})`,
      input: 'textarea',
      inputLabel: 'Motivo de anulación *',
      inputPlaceholder: 'Indica el motivo de la anulación...',
      showCancelButton: true,
      confirmButtonText: 'Anular Egreso',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      background: isDark ? '#1e293b' : '#ffffff',
      color: isDark ? '#f1f5f9' : '#1e293b',
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return 'Debes ingresar un motivo de anulación';
        }
        return null;
      },
    });

    if (!result.isConfirmed || !result.value) return;

    try {
      await cajaApi.anularEgreso(egreso.id_egreso, String(result.value).trim());
      showToast('Egreso anulado correctamente', 'success');
      void fetchDashboard(filters);
    } catch (err) {
      let msg = 'No se pudo anular el egreso.';
      if (err instanceof AxiosError) {
        const errData = err.response?.data as ApiErrorPayload | undefined;
        if (errData?.error) msg = String(errData.error);
      }
      showErrorAlert('Error', msg);
    }
  };

  return {
    canFilterSucursal,
    canRegistrarEgreso,
    sucursales,
    filters,
    quickRange,
    data,
    loading,
    downloadingFormat,
    applyQuickRange,
    updateFilter,
    refresh,
    downloadReport,
    anularEgreso,
  };
}
