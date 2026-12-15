import { useCallback, useEffect, useRef, useState } from 'react';
import axios, { AxiosError } from 'axios';
import Swal from 'sweetalert2';
import { productosApi } from '@/features/productos/api/productosApi';
import type {
  Producto,
  ProductoStockDeleteError,
} from '@/features/productos/types/producto.types';
import { showConfirmDialog, showToast } from '@/shared/utils/alerts';

const PAGE_SIZE = 10;

export function useProductos(selectedSucursalId?: number | null) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [incluirInactivos, setIncluirInactivos] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Debounce de 300ms para búsqueda 100% en backend
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchProductos = useCallback(
    async (
      page: number,
      search: string,
      includeInactive: boolean,
      sucursalId?: number | null,
    ) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const res = await productosApi.list({
          page,
          search,
          incluirInactivos: includeInactive,
          idSucursal: sucursalId,
          signal: controller.signal,
        });
        setProductos(res.results ?? []);
        setTotalCount(res.count ?? 0);
      } catch (err) {
        if (axios.isCancel(err)) return;
        showToast('Error al cargar productos', 'error');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    void fetchProductos(
      currentPage,
      debouncedSearch,
      incluirInactivos,
      selectedSucursalId,
    );
    return () => {
      abortRef.current?.abort();
    };
  }, [
    currentPage,
    debouncedSearch,
    incluirInactivos,
    selectedSucursalId,
    fetchProductos,
  ]);

  const reload = useCallback(() => {
    void fetchProductos(
      currentPage,
      debouncedSearch,
      incluirInactivos,
      selectedSucursalId,
    );
  }, [
    currentPage,
    debouncedSearch,
    incluirInactivos,
    selectedSucursalId,
    fetchProductos,
  ]);

  const ajustarStock = async (producto: Producto, delta: number) => {
    if (producto.stock_sucursal + delta < 0) return;
    setAdjustingId(producto.id_producto);
    try {
      const res = await productosApi.ajustarStock(
        producto.id_producto,
        delta,
        selectedSucursalId,
      );
      setProductos((prev) =>
        prev.map((p) =>
          p.id_producto === producto.id_producto
            ? { ...p, stock_sucursal: res.stock_sucursal }
            : p,
        ),
      );
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data?.error) {
        showToast(String(err.response.data.error), 'error');
      } else {
        showToast('Error al ajustar stock', 'error');
      }
    } finally {
      setAdjustingId(null);
    }
  };

  const handleToggleInactivos = (checked: boolean) => {
    setIncluirInactivos(checked);
    setCurrentPage(1);
  };

  const deleteProducto = async (producto: Producto) => {
    const confirmed = await showConfirmDialog({
      title: '¿Eliminar producto?',
      text: `Se desactivará "${producto.nombre_producto}" del catálogo.`,
      confirmButtonText: 'Sí, eliminar',
      icon: 'warning',
    });
    if (!confirmed) return;

    try {
      await productosApi.remove(producto.id_producto);
      showToast('Producto eliminado correctamente', 'success');

      if (productos.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        reload();
      }
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data) {
        const errData = err.response.data as ProductoStockDeleteError;
        if (errData.stock_total && errData.detalle_sucursales) {
          const isDark = document.documentElement.classList.contains('dark');
          const branchItems = errData.detalle_sucursales
            .map(
              (d) =>
                `<li style="margin: 4px 0;"><strong>${d.sucursal}:</strong> ${d.stock} unidades</li>`,
            )
            .join('');

          void Swal.fire({
            icon: 'error',
            title: errData.error || 'No se puede eliminar',
            html: `
              <div style="text-align:left; font-size: 0.9rem;">
                <p style="margin-bottom:8px;">${errData.razon ?? 'El producto aún tiene stock en inventario.'}</p>
                <p style="margin-bottom:6px;"><strong>Stock total:</strong> ${errData.stock_total} unidades</p>
                <ul style="padding-left:18px; margin-bottom:10px; list-style:disc;">${branchItems}</ul>
                ${errData.sugerencia ? `<p style="opacity:0.85; font-size:0.85rem;">💡 ${errData.sugerencia}</p>` : ''}
              </div>
            `,
            confirmButtonColor: '#2563eb',
            background: isDark ? '#1e293b' : '#ffffff',
            color: isDark ? '#f1f5f9' : '#1e293b',
          });
          return;
        }
        showToast(errData.error || 'Error al eliminar producto', 'error');
        return;
      }
      showToast('Error al eliminar producto', 'error');
    }
  };

  const reactivarProducto = async (producto: Producto) => {
    const confirmed = await showConfirmDialog({
      title: '¿Reactivar producto?',
      text: `"${producto.nombre_producto}" volverá a estar activo en el catálogo.`,
      confirmButtonText: 'Sí, reactivar',
      icon: 'question',
    });
    if (!confirmed) return;

    try {
      await productosApi.reactivar(producto.id_producto);
      showToast('Producto reactivado correctamente', 'success');
      reload();
    } catch {
      showToast('Error al reactivar producto', 'error');
    }
  };

  return {
    productos,
    loading,
    adjustingId,
    currentPage,
    totalPages,
    totalCount,
    searchInput,
    incluirInactivos,
    setCurrentPage,
    setSearchInput,
    setIncluirInactivos: handleToggleInactivos,
    reload,
    ajustarStock,
    deleteProducto,
    reactivarProducto,
  };
}
