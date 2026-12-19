import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { sucursalesApi } from '@/features/sucursales/api/sucursalesApi';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useSucursales() {
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Debounce 300ms para búsqueda 100% a nivel backend
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchSucursales = useCallback(async (page: number, search: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const res = await sucursalesApi.list({
        page,
        search,
        incluirInactivas: true,
        signal: controller.signal,
      });
      setSucursales(res.results ?? []);
      setTotalCount(res.count ?? 0);
    } catch (err) {
      if (axios.isCancel(err)) return;
      showToast('Error al cargar sucursales', 'error');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchSucursales(currentPage, debouncedSearch);
    return () => {
      abortRef.current?.abort();
    };
  }, [currentPage, debouncedSearch, fetchSucursales]);

  const reload = useCallback(() => {
    void fetchSucursales(currentPage, debouncedSearch);
  }, [currentPage, debouncedSearch, fetchSucursales]);

  const desactivarSucursal = async (sucursal: Sucursal) => {
    const confirmed = await showConfirmDialog({
      title: '¿Desactivar sucursal?',
      text: `La sucursal "${sucursal.nombre}" pasará a estado inactiva.`,
      confirmButtonText: 'Sí, desactivar',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await sucursalesApi.remove(sucursal.id_sucursal);
      showToast('Sucursal desactivada correctamente', 'success');
      reload();
    } catch {
      showToast('Error al desactivar la sucursal', 'error');
    }
  };

  const reactivarSucursal = async (sucursal: Sucursal) => {
    const confirmed = await showConfirmDialog({
      title: '¿Reactivar sucursal?',
      text: `La sucursal "${sucursal.nombre}" volverá a estar activa.`,
      confirmButtonText: 'Sí, reactivar',
      icon: 'question',
    });
    if (!confirmed) return;

    try {
      await sucursalesApi.reactivar(sucursal.id_sucursal);
      showToast('Sucursal reactivada correctamente', 'success');
      reload();
    } catch {
      showToast('Error al reactivar la sucursal', 'error');
    }
  };

  return {
    sucursales,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    desactivarSucursal,
    reactivarSucursal,
  };
}
