import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { inventarioApi } from '@/features/inventario/api/inventarioApi';
import type { InventarioItem } from '@/features/inventario/types/inventario.types';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useInventario() {
  const [inventarios, setInventarios] = useState<InventarioItem[]>([]);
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

  const fetchInventario = useCallback(async (page: number, search: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const res = await inventarioApi.list({
        page,
        search,
        signal: controller.signal,
      });
      setInventarios(res.results ?? []);
      setTotalCount(res.count ?? 0);
    } catch (err) {
      if (axios.isCancel(err)) return;
      showToast('Error al cargar inventario', 'error');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchInventario(currentPage, debouncedSearch);
    return () => {
      abortRef.current?.abort();
    };
  }, [currentPage, debouncedSearch, fetchInventario]);

  const reload = useCallback(() => {
    void fetchInventario(currentPage, debouncedSearch);
  }, [currentPage, debouncedSearch, fetchInventario]);

  const deleteInventario = async (item: InventarioItem) => {
    const confirmed = await showConfirmDialog({
      title: '¿Eliminar registro de inventario?',
      text: `Se eliminará el stock de "${item.nombre_producto}" en "${item.nombre_sucursal}".`,
      confirmButtonText: 'Sí, eliminar',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await inventarioApi.remove(item.id_inventario);
      showToast('Registro de inventario eliminado correctamente', 'success');

      if (inventarios.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        reload();
      }
    } catch {
      showToast('Error al eliminar registro de inventario', 'error');
    }
  };

  return {
    inventarios,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    deleteInventario,
  };
}
