import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '@/features/auth/context/AuthContext';
import { cajaApi } from '@/features/caja/api/cajaApi';
import type {
  CajaEstadoActual,
  CajaInicio,
  CajaInicioCreatePayload,
} from '@/features/caja/types/caja.types';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import {
  showConfirmDialog,
  showErrorAlert,
  showToast,
} from '@/shared/utils/alerts';

export function useCajaInicio() {
  const { user } = useAuth();
  const isSuperAdmin = canPerformAction(user?.numero_rol, 'ver_filtro_sucursal');

  const [estadoActual, setEstadoActual] = useState<CajaEstadoActual>({
    abierta: false,
    caja: null,
    resumen: null,
  });
  const [cajas, setCajas] = useState<CajaInicio[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [selectedSucursalId, setSelectedSucursalId] = useState<string>(
    user?.id_sucursal ? String(user.id_sucursal) : '',
  );
  const [loading, setLoading] = useState(true);
  const [loadingEstado, setLoadingEstado] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const listAbortRef = useRef<AbortController | null>(null);
  const estadoAbortRef = useRef<AbortController | null>(null);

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

  const fetchEstadoActual = useCallback(async () => {
    estadoAbortRef.current?.abort();
    const controller = new AbortController();
    estadoAbortRef.current = controller;

    setLoadingEstado(true);
    try {
      const sucId =
        isSuperAdmin && selectedSucursalId
          ? Number(selectedSucursalId)
          : undefined;
      const res = await cajaApi.getEstadoActual(sucId, controller.signal);
      setEstadoActual(res);
    } catch (err) {
      if (err instanceof AxiosError && err.code === 'ERR_CANCELED') return;
    } finally {
      if (estadoAbortRef.current === controller) {
        setLoadingEstado(false);
      }
    }
  }, [isSuperAdmin, selectedSucursalId]);

  const fetchCajas = useCallback(async () => {
    listAbortRef.current?.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    setLoading(true);
    try {
      const res = await cajaApi.list({
        page: currentPage,
        search: debouncedSearch,
        signal: controller.signal,
      });
      setCajas(res.results);
      setTotalCount(res.count);
    } catch (err) {
      if (err instanceof AxiosError && err.code === 'ERR_CANCELED') return;
      showToast('Error al cargar historial de caja', 'error');
    } finally {
      if (listAbortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [currentPage, debouncedSearch]);

  useEffect(() => {
    void fetchEstadoActual();
    return () => estadoAbortRef.current?.abort();
  }, [fetchEstadoActual]);

  useEffect(() => {
    void fetchCajas();
    return () => listAbortRef.current?.abort();
  }, [fetchCajas]);

  const abrirCaja = async (payload: CajaInicioCreatePayload): Promise<boolean> => {
    setSubmitting(true);
    try {
      const finalPayload: CajaInicioCreatePayload = {
        ...payload,
        ...(isSuperAdmin && selectedSucursalId
          ? { id_sucursal: Number(selectedSucursalId) }
          : {}),
      };
      await cajaApi.abrirCaja(finalPayload);
      showToast('Jornada iniciada: caja abierta correctamente', 'success');
      await Promise.all([fetchEstadoActual(), fetchCajas()]);
      return true;
    } catch (err) {
      let msg = 'No se pudo abrir la caja.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.detail) msg = String(data.detail);
        else if (data?.monto_inicial) msg = String(data.monto_inicial);
      }
      showErrorAlert('Error al abrir caja', msg);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const cerrarCaja = async (
    caja: CajaInicio,
    montoCierre: number,
    observaciones?: string,
  ) => {
    const confirmed = await showConfirmDialog({
      title: '¿Confirmar arqueo y cerrar caja?',
      text: `Se cerrará la caja #${caja.id_caja} con Bs ${montoCierre.toFixed(2)} en físico contado.`,
      confirmButtonText: 'Sí, cerrar jornada',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await cajaApi.cerrarCaja(caja.id_caja, {
        monto_cierre: montoCierre,
        ...(observaciones?.trim() ? { observaciones: observaciones.trim() } : {}),
      });
      showToast('Arqueo registrado y caja cerrada correctamente', 'success');
      await Promise.all([fetchEstadoActual(), fetchCajas()]);
    } catch (err) {
      let msg = 'No se pudo cerrar la caja.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.error) msg = String(data.error);
      }
      showErrorAlert('Error al cerrar caja', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return {
    user,
    isSuperAdmin,
    sucursales,
    selectedSucursalId,
    setSelectedSucursalId,
    estadoActual,
    cajas,
    loading,
    loadingEstado,
    submitting,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    abrirCaja,
    cerrarCaja,
    reloadEstado: fetchEstadoActual,
  };
}
