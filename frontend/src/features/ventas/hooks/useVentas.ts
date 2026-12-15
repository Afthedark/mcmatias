import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ventasApi } from '@/features/ventas/api/ventasApi';
import type { Venta } from '@/features/ventas/types/venta.types';
import { showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useVentas() {
  const [ventas, setVentas] = useState<Venta[]>([]);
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

  const fetchVentas = useCallback(async (page: number, search: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const res = await ventasApi.list({
        page,
        search,
        signal: controller.signal,
      });
      setVentas(res.results ?? []);
      setTotalCount(res.count ?? 0);
    } catch (err) {
      if (axios.isCancel(err)) return;
      showToast('Error al cargar ventas', 'error');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchVentas(currentPage, debouncedSearch);
    return () => {
      abortRef.current?.abort();
    };
  }, [currentPage, debouncedSearch, fetchVentas]);

  const reload = useCallback(() => {
    void fetchVentas(currentPage, debouncedSearch);
  }, [currentPage, debouncedSearch, fetchVentas]);

  const reloadFirstPage = useCallback(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      void fetchVentas(1, debouncedSearch);
    }
  }, [currentPage, debouncedSearch, fetchVentas]);

  return {
    ventas,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    reloadFirstPage,
  };
}
