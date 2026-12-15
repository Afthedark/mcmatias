import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { categoriasApi } from '@/features/categorias/api/categoriasApi';
import type {
  Categoria,
  CategoriaTipo,
} from '@/features/categorias/types/categoria.types';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useCategorias(tipo: CategoriaTipo) {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [incluirInactivas, setIncluirInactivas] = useState(false);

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

  const fetchCategorias = useCallback(
    async (page: number, search: string, includeInactive: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const res = await categoriasApi.list({
          tipo,
          page,
          search,
          incluirInactivas: includeInactive,
          signal: controller.signal,
        });
        setCategorias(res.results ?? []);
        setTotalCount(res.count ?? 0);
      } catch (err) {
        if (axios.isCancel(err)) return;
        showToast('Error al cargar categorías', 'error');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [tipo],
  );

  useEffect(() => {
    void fetchCategorias(currentPage, debouncedSearch, incluirInactivas);
    return () => {
      abortRef.current?.abort();
    };
  }, [currentPage, debouncedSearch, incluirInactivas, fetchCategorias]);

  const reload = useCallback(() => {
    void fetchCategorias(currentPage, debouncedSearch, incluirInactivas);
  }, [currentPage, debouncedSearch, incluirInactivas, fetchCategorias]);

  const handleToggleInactivas = (checked: boolean) => {
    setIncluirInactivas(checked);
    setCurrentPage(1);
  };

  const desactivarCategoria = async (categoria: Categoria) => {
    const confirmed = await showConfirmDialog({
      title: '¿Desactivar categoría?',
      text: `La categoría "${categoria.nombre_categoria}" dejará de mostrarse como activa.`,
      confirmButtonText: 'Sí, desactivar',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await categoriasApi.remove(categoria.id_categoria);
      showToast('Categoría desactivada correctamente', 'success');

      if (categorias.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        reload();
      }
    } catch {
      showToast('Error al desactivar categoría', 'error');
    }
  };

  const reactivarCategoria = async (categoria: Categoria) => {
    const confirmed = await showConfirmDialog({
      title: '¿Reactivar categoría?',
      text: `La categoría "${categoria.nombre_categoria}" volverá a estar activa.`,
      confirmButtonText: 'Sí, reactivar',
      icon: 'question',
    });
    if (!confirmed) return;

    try {
      await categoriasApi.reactivar(categoria.id_categoria);
      showToast('Categoría reactivada correctamente', 'success');
      reload();
    } catch {
      showToast('Error al reactivar categoría', 'error');
    }
  };

  return {
    categorias,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    incluirInactivas,
    setCurrentPage,
    setSearchInput,
    setIncluirInactivas: handleToggleInactivas,
    reload,
    desactivarCategoria,
    reactivarCategoria,
  };
}
