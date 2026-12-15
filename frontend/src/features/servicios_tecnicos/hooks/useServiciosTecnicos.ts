import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/features/auth/context/AuthContext';
import { serviciosApi } from '@/features/servicios_tecnicos/api/serviciosApi';
import type {
  ServicioTecnico,
  VistaServicios,
} from '@/features/servicios_tecnicos/types/servicio.types';
import { canPerformAction } from '@/shared/rbac/permissions';
import { showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useServiciosTecnicos() {
  const { user } = useAuth();
  const canViewMisServicios = canPerformAction(
    user?.numero_rol,
    'ver_mis_servicios',
  );
  const canCreateServicios = canPerformAction(
    user?.numero_rol,
    'crear_servicios',
  );

  // Técnico (rol 3 sin crear_servicios) inicia en "Mis Servicios"
  const [vistaActual, setVistaActual] = useState<VistaServicios>(() =>
    canViewMisServicios && !canCreateServicios ? 'mios' : 'todos',
  );
  const [servicios, setServicios] = useState<ServicioTecnico[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Debounce 300ms para búsqueda 100% backend
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchServicios = useCallback(
    async (
      page: number,
      search: string,
      estado: string,
      vista: VistaServicios,
      userId?: number,
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const res = await serviciosApi.list({
          page,
          search,
          estado: estado || undefined,
          idTecnicoAsignado: vista === 'mios' ? userId : undefined,
          signal: controller.signal,
        });
        setServicios(res.results ?? []);
        setTotalCount(res.count ?? 0);
      } catch (err) {
        if (axios.isCancel(err)) return;
        showToast('Error al cargar servicios técnicos', 'error');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    void fetchServicios(
      currentPage,
      debouncedSearch,
      estadoFiltro,
      vistaActual,
      user?.id_usuario,
    );
    return () => {
      abortRef.current?.abort();
    };
  }, [
    currentPage,
    debouncedSearch,
    estadoFiltro,
    vistaActual,
    user?.id_usuario,
    fetchServicios,
  ]);

  const reload = useCallback(() => {
    void fetchServicios(
      currentPage,
      debouncedSearch,
      estadoFiltro,
      vistaActual,
      user?.id_usuario,
    );
  }, [
    currentPage,
    debouncedSearch,
    estadoFiltro,
    vistaActual,
    user?.id_usuario,
    fetchServicios,
  ]);

  const handleVistaChange = (vista: VistaServicios) => {
    setVistaActual(vista);
    setCurrentPage(1);
  };

  const handleEstadoChange = (estado: string) => {
    setEstadoFiltro(estado);
    setCurrentPage(1);
  };

  return {
    servicios,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    estadoFiltro,
    vistaActual,
    canViewMisServicios,
    canCreateServicios,
    setCurrentPage,
    setSearchInput,
    setEstadoFiltro: handleEstadoChange,
    setVistaActual: handleVistaChange,
    reload,
  };
}
