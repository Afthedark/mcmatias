import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '@/features/auth/context/AuthContext';
import { almacenesApi } from '@/features/almacenes/api/almacenesApi';
import type { Almacen } from '@/features/almacenes/types/almacen.types';
import { movimientosApi } from '@/features/reportes_inventario/api/movimientosApi';
import type {
  MovimientoInventarioItem,
  MovimientosFilters,
  MovimientosResumen,
  ReportExportFormat,
} from '@/features/reportes_inventario/types/movimientos.types';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import { showToast } from '@/shared/utils/alerts';

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useMovimientosInventario() {
  const { user } = useAuth();
  const isSuperAdmin = canPerformAction(user?.numero_rol, 'ver_filtro_sucursal');

  const now = new Date();
  const [filters, setFilters] = useState<MovimientosFilters>({
    fechaDesde: formatLocalDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    fechaHasta: formatLocalDate(now),
    tipoMovimiento: '',
    sucursalId: '',
  });

  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [almacenes, setAlmacenes] = useState<Almacen[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoInventarioItem[]>(
    [],
  );
  const [resumen, setResumen] = useState<MovimientosResumen>({
    ingresos: 0,
    cambios_almacen: 0,
    ajustes: 0,
    ventas: 0,
    total_movimientos: 0,
  });

  const [loading, setLoading] = useState(true);
  const [downloadingFormat, setDownloadingFormat] =
    useState<ReportExportFormat | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrentPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    sucursalesApi
      .list({ page: 1 })
      .then((res) => {
        if (active) setSucursales(res.results);
      })
      .catch(() => {
        // Silencioso
      });
    almacenesApi
      .list({ page: 1, incluir_inactivos: false })
      .then((res) => {
        if (active) setAlmacenes(res.results);
      })
      .catch(() => {
        // Silencioso
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchMovimientos = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const [listRes, resRes] = await Promise.all([
        movimientosApi.list(
          currentPage,
          filters,
          debouncedSearch,
          controller.signal,
        ),
        movimientosApi.getResumen(filters, debouncedSearch, controller.signal),
      ]);
      setMovimientos(listRes.results);
      setTotalCount(listRes.count);
      setResumen(resRes);
    } catch (err) {
      if (err instanceof AxiosError && err.code === 'ERR_CANCELED') return;
      showToast('Error al cargar movimientos de inventario', 'error');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [currentPage, filters, debouncedSearch]);

  useEffect(() => {
    void fetchMovimientos();
    return () => abortRef.current?.abort();
  }, [fetchMovimientos]);

  const updateFilter = <K extends keyof MovimientosFilters>(
    key: K,
    value: MovimientosFilters[K],
  ) => {
    setCurrentPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const downloadReport = async (format: ReportExportFormat) => {
    setDownloadingFormat(format);
    showToast('Generando reporte Kardex...', 'info');
    try {
      await movimientosApi.downloadFile(format, filters, debouncedSearch);
      showToast('Descarga iniciada', 'success');
    } catch {
      showToast('Error al descargar el reporte', 'error');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return {
    user,
    isSuperAdmin,
    sucursales,
    almacenes,
    filters,
    movimientos,
    resumen,
    loading,
    downloadingFormat,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    updateFilter,
    reload: fetchMovimientos,
    downloadReport,
  };
}
