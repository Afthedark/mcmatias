import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '@/features/auth/context/AuthContext';
import { almacenesApi } from '@/features/almacenes/api/almacenesApi';
import type { Almacen } from '@/features/almacenes/types/almacen.types';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import {
  showConfirmDialog,
  showErrorAlert,
  showToast,
} from '@/shared/utils/alerts';

export function useAlmacenes() {
  const { user } = useAuth();
  const isSuperAdmin = canPerformAction(user?.numero_rol, 'ver_filtro_sucursal');

  const [almacenes, setAlmacenes] = useState<Almacen[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [sucursalFiltro, setSucursalFiltro] = useState<string>('');
  const [loading, setLoading] = useState(true);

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
    if (!isSuperAdmin) return;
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
  }, [isSuperAdmin]);

  const fetchAlmacenes = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const res = await almacenesApi.list({
        page: currentPage,
        search: debouncedSearch,
        id_sucursal: sucursalFiltro ? Number(sucursalFiltro) : undefined,
        incluir_inactivos: true,
        signal: controller.signal,
      });
      setAlmacenes(res.results);
      setTotalCount(res.count);
    } catch (err) {
      if (err instanceof AxiosError && err.code === 'ERR_CANCELED') return;
      showToast('Error al cargar almacenes', 'error');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [currentPage, debouncedSearch, sucursalFiltro]);

  useEffect(() => {
    void fetchAlmacenes();
    return () => abortRef.current?.abort();
  }, [fetchAlmacenes]);

  const desactivarAlmacen = async (alm: Almacen) => {
    const ok = await showConfirmDialog({
      title: '¿Desactivar almacén?',
      text: `Se desactivará "${alm.nombre}" (${alm.nombre_sucursal}).`,
      confirmButtonText: 'Sí, desactivar',
    });
    if (!ok) return;

    try {
      await almacenesApi.remove(alm.id_almacen);
      showToast('Almacén desactivado', 'success');
      void fetchAlmacenes();
    } catch (err) {
      let msg = 'No se pudo desactivar el almacén.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.error) msg = String(data.error);
      }
      showErrorAlert('No se puede desactivar', msg);
    }
  };

  const reactivarAlmacen = async (alm: Almacen) => {
    try {
      await almacenesApi.reactivar(alm.id_almacen);
      showToast('Almacén reactivado', 'success');
      void fetchAlmacenes();
    } catch {
      showErrorAlert('Error', 'No se pudo reactivar el almacén.');
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return {
    isSuperAdmin,
    userSucursalId: user?.id_sucursal ?? null,
    almacenes,
    sucursales,
    sucursalFiltro,
    setSucursalFiltro: (val: string) => {
      setCurrentPage(1);
      setSucursalFiltro(val);
    },
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload: fetchAlmacenes,
    desactivarAlmacen,
    reactivarAlmacen,
  };
}
