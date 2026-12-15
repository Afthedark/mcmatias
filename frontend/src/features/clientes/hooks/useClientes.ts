import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { clientesApi } from '@/features/clientes/api/clientesApi';
import type { Cliente } from '@/features/clientes/types/cliente.types';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useClientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [incluirInactivos, setIncluirInactivos] = useState(false);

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

  const fetchClientes = useCallback(
    async (page: number, search: string, includeInactive: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const res = await clientesApi.list({
          page,
          search,
          incluirInactivos: includeInactive,
          signal: controller.signal,
        });
        setClientes(res.results ?? []);
        setTotalCount(res.count ?? 0);
      } catch (err) {
        if (axios.isCancel(err)) return;
        showToast('Error al cargar clientes', 'error');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    void fetchClientes(currentPage, debouncedSearch, incluirInactivos);
    return () => {
      abortRef.current?.abort();
    };
  }, [currentPage, debouncedSearch, incluirInactivos, fetchClientes]);

  const reload = useCallback(() => {
    void fetchClientes(currentPage, debouncedSearch, incluirInactivos);
  }, [currentPage, debouncedSearch, incluirInactivos, fetchClientes]);

  const handleToggleInactivos = (checked: boolean) => {
    setIncluirInactivos(checked);
    setCurrentPage(1);
  };

  const deleteCliente = async (cliente: Cliente) => {
    const confirmed = await showConfirmDialog({
      title: '¿Desactivar cliente?',
      text: `El cliente "${cliente.nombre_apellido}" pasará a estado inactivo.`,
      confirmButtonText: 'Sí, desactivar',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await clientesApi.remove(cliente.id_cliente);
      showToast('Cliente desactivado correctamente', 'success');

      if (clientes.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        reload();
      }
    } catch {
      showToast('Error al desactivar cliente', 'error');
    }
  };

  const reactivarCliente = async (cliente: Cliente) => {
    const confirmed = await showConfirmDialog({
      title: '¿Reactivar cliente?',
      text: `El cliente "${cliente.nombre_apellido}" volverá a estar activo.`,
      confirmButtonText: 'Sí, reactivar',
      icon: 'question',
    });
    if (!confirmed) return;

    try {
      await clientesApi.reactivar(cliente.id_cliente);
      showToast('Cliente reactivado correctamente', 'success');
      reload();
    } catch {
      showToast('Error al reactivar cliente', 'error');
    }
  };

  return {
    clientes,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    incluirInactivos,
    setCurrentPage,
    setSearchInput,
    setIncluirInactivos: handleToggleInactivos,
    reload,
    deleteCliente,
    reactivarCliente,
  };
}
