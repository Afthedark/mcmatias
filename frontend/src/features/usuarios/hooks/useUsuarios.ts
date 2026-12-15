import { useCallback, useEffect, useRef, useState } from 'react';
import axios, { AxiosError } from 'axios';
import { usuariosApi } from '@/features/usuarios/api/usuariosApi';
import type {
  RolItem,
  SucursalRef,
  Usuario,
} from '@/features/usuarios/types/usuario.types';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<RolItem[]>([]);
  const [sucursales, setSucursales] = useState<SucursalRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Cargar catálogos (roles fijos + sucursales)
  useEffect(() => {
    void Promise.all([usuariosApi.listRoles(), usuariosApi.listSucursales()])
      .then(([r, s]) => {
        setRoles(r);
        setSucursales(s);
      })
      .catch(() => {
        showToast('Error al cargar roles o sucursales', 'error');
      });
  }, []);

  // Debounce 300ms para búsqueda 100% a nivel backend
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchUsuarios = useCallback(async (page: number, search: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const res = await usuariosApi.list({
        page,
        search,
        signal: controller.signal,
      });
      setUsuarios(res.results ?? []);
      setTotalCount(res.count ?? 0);
    } catch (err) {
      if (axios.isCancel(err)) return;
      showToast('Error al cargar usuarios', 'error');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchUsuarios(currentPage, debouncedSearch);
    return () => {
      abortRef.current?.abort();
    };
  }, [currentPage, debouncedSearch, fetchUsuarios]);

  const reload = useCallback(() => {
    void fetchUsuarios(currentPage, debouncedSearch);
  }, [currentPage, debouncedSearch, fetchUsuarios]);

  const desactivarUsuario = async (usuario: Usuario) => {
    const confirmed = await showConfirmDialog({
      title: '¿Desactivar usuario?',
      text: `"${usuario.nombre_apellido}" no podrá iniciar sesión hasta que sea reactivado.`,
      confirmButtonText: 'Sí, desactivar',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await usuariosApi.remove(usuario.id_usuario);
      showToast('Usuario desactivado correctamente', 'success');
      reload();
    } catch (err) {
      const msg =
        err instanceof AxiosError && err.response?.data?.error
          ? String(err.response.data.error)
          : 'Error al desactivar usuario';
      showToast(msg, 'error');
    }
  };

  const reactivarUsuario = async (usuario: Usuario) => {
    const confirmed = await showConfirmDialog({
      title: '¿Reactivar usuario?',
      text: `"${usuario.nombre_apellido}" podrá iniciar sesión nuevamente.`,
      confirmButtonText: 'Sí, reactivar',
      icon: 'question',
    });
    if (!confirmed) return;

    try {
      await usuariosApi.reactivar(usuario.id_usuario);
      showToast('Usuario reactivado correctamente', 'success');
      reload();
    } catch (err) {
      const msg =
        err instanceof AxiosError && err.response?.data?.error
          ? String(err.response.data.error)
          : 'Error al reactivar usuario';
      showToast(msg, 'error');
    }
  };

  return {
    usuarios,
    roles,
    sucursales,
    loading,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    setCurrentPage,
    setSearchInput,
    reload,
    desactivarUsuario,
    reactivarUsuario,
  };
}
