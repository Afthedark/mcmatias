import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import axios, { AxiosError } from 'axios';
import {
  ArrowLeft,
  Banknote,
  Barcode,
  Building2,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  UserCheck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ventasApi } from '@/features/ventas/api/ventasApi';
import { NuevoClienteModal } from '@/features/ventas/components/NuevoClienteModal';
import type {
  CarritoItem,
  ClienteOption,
  MetodoPago,
  ProductoVentaOption,
  SucursalVentaOption,
  Venta,
} from '@/features/ventas/types/venta.types';
import { ROLES } from '@/shared/rbac/permissions';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';
import { formatCurrency, resolveMediaUrl } from '@/shared/utils/formatters';

interface NuevaVentaViewProps {
  onCancel: () => void;
  onCreated: (ventaCreada: Venta, openPrint?: boolean) => void;
}

function ProductThumb({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);

  if (!resolved || failed) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
        <Package className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
    />
  );
}

export function NuevaVentaView({ onCancel, onCreated }: NuevaVentaViewProps) {
  const { user } = useAuth();
  const isSuperAdmin = user?.numero_rol === ROLES.SUPER_ADMIN;

  // Sucursal efectiva (automática para roles != 1; seleccionable para Super Admin)
  const [sucursales, setSucursales] = useState<SucursalVentaOption[]>([]);
  const [selectedSucursalId, setSelectedSucursalId] = useState<number | null>(
    user?.id_sucursal ?? null,
  );
  const effectiveSucursalId = isSuperAdmin
    ? selectedSucursalId ?? user?.id_sucursal ?? null
    : user?.id_sucursal ?? null;

  useEffect(() => {
    if (!isSuperAdmin) return;
    void ventasApi
      .listSucursales()
      .then(setSucursales)
      .catch(() => setSucursales([]));
  }, [isSuperAdmin]);

  // Cliente
  const [clienteQuery, setClienteQuery] = useState('');
  const [clienteResults, setClienteResults] = useState<ClienteOption[]>([]);
  const [searchingClientes, setSearchingClientes] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<ClienteOption | null>(null);
  const [nuevoClienteOpen, setNuevoClienteOpen] = useState(false);
  const clienteAbortRef = useRef<AbortController | null>(null);

  // Productos (carga inicial + búsqueda 100% backend + filtro solo con stock)
  const [productoQuery, setProductoQuery] = useState('');
  const [soloConStock, setSoloConStock] = useState(true);
  const [productoResults, setProductoResults] = useState<ProductoVentaOption[]>(
    [],
  );
  const [searchingProductos, setSearchingProductos] = useState(true);
  const productoAbortRef = useRef<AbortController | null>(null);

  // Pago, efectivo recibido (cambio), mixto y Carrito
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('Efectivo');
  const [efectivoRecibido, setEfectivoRecibido] = useState('');
  const [montoEfectivoMixto, setMontoEfectivoMixto] = useState('');
  const [montoQrMixto, setMontoQrMixto] = useState('');
  const [carrito, setCarrito] = useState<CarritoItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Búsqueda backend de clientes (debounce 300ms + AbortController)
  useEffect(() => {
    const term = clienteQuery.trim();
    if (term.length < 2) {
      setClienteResults([]);
      setSearchingClientes(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      clienteAbortRef.current?.abort();
      const controller = new AbortController();
      clienteAbortRef.current = controller;
      setSearchingClientes(true);
      try {
        const res = await ventasApi.searchClientes(term, controller.signal);
        setClienteResults(res);
      } catch (err) {
        if (!axios.isCancel(err)) setClienteResults([]);
      } finally {
        if (!controller.signal.aborted) setSearchingClientes(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      clienteAbortRef.current?.abort();
    };
  }, [clienteQuery]);

  // Carga inicial y búsqueda 100% backend de productos (debounce 250ms + AbortController)
  useEffect(() => {
    const term = productoQuery.trim();
    const timer = window.setTimeout(async () => {
      productoAbortRef.current?.abort();
      const controller = new AbortController();
      productoAbortRef.current = controller;
      setSearchingProductos(true);
      try {
        const res = await ventasApi.searchProductos(term, {
          soloConStock,
          idSucursal: effectiveSucursalId,
          signal: controller.signal,
        });
        setProductoResults(res);
      } catch (err) {
        if (!axios.isCancel(err)) setProductoResults([]);
      } finally {
        if (!controller.signal.aborted) setSearchingProductos(false);
      }
    }, term ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      productoAbortRef.current?.abort();
    };
  }, [productoQuery, soloConStock, effectiveSucursalId]);

  const agregarProducto = (prod: ProductoVentaOption) => {
    if (!prod.stock_ilimitado && prod.stock_sucursal <= 0) {
      showToast('Este producto no tiene stock en tu sucursal', 'warning');
      return;
    }

    const existing = carrito.find((i) => i.id_producto === prod.id_producto);
    if (
      !prod.stock_ilimitado &&
      existing &&
      existing.cantidad >= prod.stock_sucursal
    ) {
      showToast(
        `Stock máximo alcanzado (${prod.stock_sucursal} disponibles)`,
        'warning',
      );
      return;
    }

    setCarrito((prev) => {
      const found = prev.find((i) => i.id_producto === prod.id_producto);
      if (found) {
        return prev.map((i) =>
          i.id_producto === prod.id_producto
            ? {
                ...i,
                cantidad: prod.stock_ilimitado
                  ? i.cantidad + 1
                  : Math.min(i.cantidad + 1, prod.stock_sucursal),
                stock_disponible: prod.stock_sucursal,
                stock_ilimitado: prod.stock_ilimitado,
              }
            : i,
        );
      }
      return [
        ...prev,
        {
          id_producto: prod.id_producto,
          nombre_producto: prod.nombre_producto,
          precio: Number(prod.precio),
          cantidad: 1,
          stock_disponible: prod.stock_sucursal,
          stock_ilimitado: prod.stock_ilimitado,
        },
      ];
    });
  };

  // Soporte rápido para lector de código de barras (Enter agrega coincidencia exacta o único resultado)
  const handleProductKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const term = productoQuery.trim();
    if (!term || productoResults.length === 0) return;

    const exactBarcode = productoResults.find(
      (p) => p.codigo_barras && p.codigo_barras.toLowerCase() === term.toLowerCase(),
    );
    const target =
      exactBarcode ?? (productoResults.length === 1 ? productoResults[0] : null);
    if (target) {
      agregarProducto(target);
      setProductoQuery('');
      showToast(`"${target.nombre_producto}" agregado`, 'success');
    }
  };

  const actualizarCantidad = (idProducto: number, nuevaCantidad: number) => {
    if (nuevaCantidad < 1) {
      setCarrito((prev) => prev.filter((i) => i.id_producto !== idProducto));
      return;
    }
    setCarrito((prev) =>
      prev.map((i) => {
        if (i.id_producto !== idProducto) return i;
        if (!i.stock_ilimitado && nuevaCantidad > i.stock_disponible) {
          showToast(
            `Solo hay ${i.stock_disponible} unidades disponibles`,
            'warning',
          );
          return { ...i, cantidad: i.stock_disponible };
        }
        return { ...i, cantidad: nuevaCantidad };
      }),
    );
  };

  const eliminarDelCarrito = (idProducto: number) => {
    setCarrito((prev) => prev.filter((i) => i.id_producto !== idProducto));
  };

  const getCantidadEnCarrito = (idProducto: number): number =>
    carrito.find((i) => i.id_producto === idProducto)?.cantidad ?? 0;

  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  const totalVenta = carrito.reduce(
    (sum, item) => sum + item.precio * item.cantidad,
    0,
  );

  const montoRecibidoNum = Number(efectivoRecibido || 0);
  const cambio =
    metodoPago === 'Efectivo' && efectivoRecibido !== '' && !Number.isNaN(montoRecibidoNum)
      ? montoRecibidoNum - totalVenta
      : null;

  const mixtoEfectivoNum = Number(montoEfectivoMixto || 0);
  const mixtoQrNum = Number(montoQrMixto || 0);
  const mixtoSuma = mixtoEfectivoNum + mixtoQrNum;
  const mixtoDiff = Number((totalVenta - mixtoSuma).toFixed(2));
  const mixtoValido =
    metodoPago !== 'Mixto' ||
    (mixtoEfectivoNum > 0 &&
      mixtoQrNum > 0 &&
      Math.abs(mixtoSuma - totalVenta) <= 0.01);

  const handleMixtoEfectivoChange = (val: string) => {
    setMontoEfectivoMixto(val);
    const num = Number(val);
    if (val !== '' && !Number.isNaN(num) && num >= 0 && num <= totalVenta) {
      const restante = Number((totalVenta - num).toFixed(2));
      setMontoQrMixto(restante > 0 ? String(restante) : '0');
    }
  };

  const canConfirm = Boolean(
    clienteSeleccionado && carrito.length > 0 && mixtoValido && !submitting,
  );

  const confirmarVenta = async () => {
    if (!clienteSeleccionado || carrito.length === 0) {
      showToast('Seleccione un cliente y al menos un producto', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const ventaCreada = await ventasApi.create({
        id_cliente: clienteSeleccionado.id_cliente,
        total_venta: totalVenta,
        tipo_pago: metodoPago,
        monto_efectivo:
          metodoPago === 'Mixto'
            ? mixtoEfectivoNum
            : metodoPago === 'Efectivo'
              ? totalVenta
              : 0,
        monto_qr:
          metodoPago === 'Mixto'
            ? mixtoQrNum
            : metodoPago === 'QR'
              ? totalVenta
              : 0,
        id_sucursal: isSuperAdmin ? effectiveSucursalId : undefined,
      });

      let detallesCreados = 0;
      for (const item of carrito) {
        try {
          await ventasApi.createDetalle({
            id_venta: ventaCreada.id_venta,
            id_producto: item.id_producto,
            cantidad: item.cantidad,
            precio_venta: item.precio,
          });
          detallesCreados++;
        } catch (detalleErr) {
          let errMsg =
            'Error al agregar producto (verifique stock disponible).';
          if (detalleErr instanceof AxiosError && detalleErr.response?.data) {
            const d = detalleErr.response.data as Record<string, unknown>;
            const raw = d.cantidad ?? d.id_producto ?? d.detail;
            if (Array.isArray(raw) && raw[0]) errMsg = String(raw[0]);
            else if (raw) errMsg = String(raw);
          }

          if (detallesCreados === 0) {
            try {
              await ventasApi.remove(ventaCreada.id_venta);
            } catch {
              // Ignorar error de limpieza
            }
          }

          showErrorAlert('Stock insuficiente / Error en detalle', errMsg);
          return;
        }
      }

      const isDark = document.documentElement.classList.contains('dark');
      const pagoDetalle =
        metodoPago === 'Mixto'
          ? `Mixto · Efec: ${formatCurrency(mixtoEfectivoNum)} / QR: ${formatCurrency(mixtoQrNum)}`
          : metodoPago;
      const result = await Swal.fire({
        icon: 'success',
        title: '¡Venta registrada!',
        html: `
          <p style="font-size:0.95rem; margin-bottom:4px;">Boleta <strong>${ventaCreada.numero_boleta}</strong></p>
          <p style="font-size:0.9rem; opacity:0.85;">Total cobrado: <strong>${formatCurrency(ventaCreada.total_venta)}</strong> (${pagoDetalle})</p>
        `,
        showCancelButton: true,
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Imprimir Boleta',
        cancelButtonText: 'Volver a Ventas',
        background: isDark ? '#1e293b' : '#ffffff',
        color: isDark ? '#f1f5f9' : '#1e293b',
      });

      onCreated(ventaCreada, result.isConfirmed);
    } catch (err) {
      let msg = 'Error al crear la venta.';
      if (err instanceof AxiosError && err.response?.data?.detail) {
        msg = String(err.response.data.detail);
      }
      showErrorAlert('Error al registrar venta', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header compacto */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Punto de Venta (POS)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Selecciona cliente, agrega productos y cobra desde el panel derecho
            </p>
          </div>
        </div>

        {isSuperAdmin && sucursales.length > 0 ? (
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <select
              value={effectiveSucursalId ?? ''}
              onChange={(e) => {
                setSelectedSucursalId(Number(e.target.value));
                setCarrito([]);
              }}
              aria-label="Sucursal de venta"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {sucursales.map((s) => (
                <option key={s.id_sucursal} value={s.id_sucursal}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        ) : (
          user?.nombre_sucursal && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Sucursal: {user.nombre_sucursal}</span>
            </div>
          )
        )}
      </div>

      {/* Layout POS 2 Paneles */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* PANEL IZQUIERDO (~65%): Cliente Compacto + Catálogo en Grilla */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          {/* 1. Barra Compacta de Cliente */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                1
              </span>
              Seleccionar Cliente
            </h2>
            {clienteSeleccionado ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Cliente seleccionado
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {clienteSeleccionado.nombre_apellido}
                      {clienteSeleccionado.cedula_identidad && (
                        <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                          · CI: {clienteSeleccionado.cedula_identidad}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClienteSeleccionado(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                  Cambiar cliente
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={clienteQuery}
                      onChange={(e) => setClienteQuery(e.target.value)}
                      placeholder="Buscar cliente por nombre, CI o celular..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setNuevoClienteOpen(true)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20"
                  >
                    <UserPlus className="h-4 w-4" />
                    Nuevo Cliente
                  </button>
                </div>

                {clienteQuery.trim().length >= 2 && (
                  <div className="absolute right-0 left-0 z-30 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    {searchingClientes ? (
                      <p className="p-3 text-center text-xs text-slate-400">
                        Buscando clientes...
                      </p>
                    ) : clienteResults.length === 0 ? (
                      <p className="p-3 text-center text-xs text-slate-400">
                        No se encontraron clientes
                      </p>
                    ) : (
                      clienteResults.map((c) => (
                        <button
                          key={c.id_cliente}
                          type="button"
                          onClick={() => {
                            setClienteSeleccionado(c);
                            setClienteQuery('');
                            setClienteResults([]);
                          }}
                          className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-2.5 text-left text-sm transition last:border-b-0 hover:bg-blue-50/60 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {c.nombre_apellido}
                          </span>
                          {c.cedula_identidad && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              CI: {c.cedula_identidad}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Catálogo de Productos (Grilla 2 columnas + scroll interno) */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    2
                  </span>
                  Agregar Productos
                </h2>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={soloConStock}
                    onChange={(e) => setSoloConStock(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Solo con stock</span>
                </label>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={productoQuery}
                  onChange={(e) => setProductoQuery(e.target.value)}
                  onKeyDown={handleProductKeyDown}
                  placeholder="Buscar producto por nombre o escanear código de barras (Enter para agregar)..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-9 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {productoQuery && (
                  <button
                    type="button"
                    onClick={() => setProductoQuery('')}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="sidebar-scroll max-h-[calc(100vh-300px)] min-h-[320px] overflow-y-auto p-4">
              {searchingProductos ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  Cargando productos...
                </p>
              ) : productoResults.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  {soloConStock
                    ? 'No hay productos con stock disponible en esta sucursal. Asigna stock desde "Productos e Inventario" o desmarca "Solo con stock".'
                    : 'No se encontraron productos para esta búsqueda.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {productoResults.map((prod) => {
                    const qtyInCart = getCantidadEnCarrito(prod.id_producto);
                    const sinStock = !prod.stock_ilimitado && prod.stock_sucursal <= 0;
                    const maxReached =
                      !prod.stock_ilimitado && qtyInCart >= prod.stock_sucursal;
                    return (
                      <div
                        key={prod.id_producto}
                        className={[
                          'flex items-center justify-between gap-3 rounded-xl border p-3 transition',
                          sinStock
                            ? 'border-slate-200 bg-slate-50/70 opacity-65 dark:border-slate-800 dark:bg-slate-900/50'
                            : qtyInCart > 0
                              ? 'border-blue-400 bg-blue-50/40 dark:border-blue-500/60 dark:bg-blue-500/10'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-slate-700',
                        ].join(' ')}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <ProductThumb
                            src={prod.foto_producto}
                            alt={prod.nombre_producto}
                          />
                          <div className="min-w-0">
                            <p
                              title={prod.nombre_producto}
                              className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100"
                            >
                              {prod.nombre_producto}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1 truncate font-mono">
                                <Barcode className="h-3 w-3 shrink-0" />
                                {prod.codigo_barras || 'Sin código'}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                {formatCurrency(prod.precio)}
                              </span>
                              <span
                                className={[
                                  'rounded-full px-2 py-0.5 text-[10px] font-bold',
                                  prod.stock_ilimitado
                                    ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300'
                                    : sinStock
                                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                                      : prod.stock_sucursal <= 5
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
                                ].join(' ')}
                              >
                                {prod.stock_ilimitado
                                  ? '∞ Ilimitado'
                                  : sinStock
                                    ? 'Sin stock'
                                    : `Stock: ${prod.stock_sucursal}`}
                              </span>
                              {qtyInCart > 0 && (
                                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  En carrito: {qtyInCart}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={sinStock || maxReached}
                          onClick={() => agregarProducto(prod)}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
                          title={
                            sinStock
                              ? 'Sin stock disponible'
                              : maxReached
                                ? 'Stock máximo en carrito'
                                : 'Agregar al carrito'
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PANEL DERECHO (~35%, sticky): Ticket / Cobro Integrado */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-20 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {/* Cabecera Carrito */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Resumen de Venta
                </h2>
                {totalItems > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {totalItems}
                  </span>
                )}
              </div>

              {carrito.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCarrito([])}
                  className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
                >
                  Vaciar
                </button>
              )}
            </div>

            {/* Lista de ítems del carrito */}
            <div className="sidebar-scroll max-h-[260px] overflow-y-auto px-4 py-3">
              {carrito.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <ShoppingCart className="mb-2 h-8 w-8 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm text-slate-400">
                    Tu carrito está vacío
                  </p>
                  <p className="text-xs text-slate-400">
                    Agrega productos desde el catálogo
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {carrito.map((item) => (
                    <div
                      key={item.id_producto}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                            {item.nombre_producto}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatCurrency(item.precio)} c/u
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => eliminarDelCarrito(item.id_producto)}
                          className="rounded p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/10"
                          title="Quitar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              actualizarCantidad(
                                item.id_producto,
                                item.cantidad - 1,
                              )
                            }
                            className="rounded-md border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={item.cantidad}
                            onChange={(e) =>
                              actualizarCantidad(
                                item.id_producto,
                                Number(e.target.value) || 1,
                              )
                            }
                            className="w-11 rounded-md border border-slate-300 bg-white py-0.5 text-center text-xs font-bold text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              actualizarCantidad(
                                item.id_producto,
                                item.cantidad + 1,
                              )
                            }
                            className="rounded-md border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {formatCurrency(item.precio * item.cantidad)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Método de Pago integrado + Cambio + Total + Confirmar */}
            <div className="space-y-3.5 border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/90">
              {/* Método de pago */}
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    3
                  </span>
                  Método de Pago
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'Efectivo', label: 'Efectivo', icon: Banknote },
                      { id: 'QR', label: 'QR', icon: QrCode },
                      { id: 'Mixto', label: 'Mixto', icon: Wallet },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = metodoPago === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMetodoPago(m.id)}
                        className={[
                          'flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 text-xs font-bold transition',
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                        ].join(' ')}
                      >
                        <Icon className="h-4 w-4" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desglose Pago Mixto */}
              {metodoPago === 'Mixto' && carrito.length > 0 && (
                <div className="space-y-2 rounded-lg border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-500/30 dark:bg-violet-500/10">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="mixtoEfectivo"
                        className="mb-1 block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                      >
                        Efectivo (Bs)
                      </label>
                      <input
                        id="mixtoEfectivo"
                        type="number"
                        min="0"
                        step="0.01"
                        value={montoEfectivoMixto}
                        onChange={(e) => handleMixtoEfectivoChange(e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="mixtoQr"
                        className="mb-1 block text-[11px] font-semibold text-cyan-700 dark:text-cyan-400"
                      >
                        QR (Bs)
                      </label>
                      <input
                        id="mixtoQr"
                        type="number"
                        min="0"
                        step="0.01"
                        value={montoQrMixto}
                        onChange={(e) => setMontoQrMixto(e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs font-bold text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">
                      Suma: <strong>{formatCurrency(mixtoSuma)}</strong>
                    </span>
                    {!mixtoValido ? (
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {mixtoEfectivoNum <= 0 || mixtoQrNum <= 0
                          ? 'Ambos montos > 0'
                          : mixtoDiff > 0
                            ? `Falta ${formatCurrency(mixtoDiff)}`
                            : `Excede ${formatCurrency(Math.abs(mixtoDiff))}`}
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        ✓ Cuadrado
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Calculadora rápida de vuelto (solo Efectivo) */}
              {metodoPago === 'Efectivo' && carrito.length > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="efectivoRecibido"
                      className="text-xs font-medium text-slate-500 dark:text-slate-400"
                    >
                      Recibido:
                    </label>
                    <input
                      id="efectivoRecibido"
                      type="number"
                      min="0"
                      step="0.50"
                      value={efectivoRecibido}
                      onChange={(e) => setEfectivoRecibido(e.target.value)}
                      placeholder="0.00"
                      className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-right text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                    />
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] text-slate-400 uppercase">
                      Cambio
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        cambio !== null && cambio < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {cambio !== null ? formatCurrency(cambio) : 'Bs 0.00'}
                    </span>
                  </div>
                </div>
              )}

              {/* Total */}
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Total a Pagar
                </span>
                <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(totalVenta)}
                </span>
              </div>

              {!clienteSeleccionado && carrito.length > 0 && (
                <p className="text-center text-xs font-medium text-amber-600 dark:text-amber-400">
                  Selecciona un cliente arriba para habilitar el cobro
                </p>
              )}

              {/* Botones de acción */}
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={!canConfirm}
                  onClick={() => void confirmarVenta()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  {submitting ? 'Procesando venta...' : 'Confirmar Venta'}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={submitting}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <NuevoClienteModal
        isOpen={nuevoClienteOpen}
        onClose={() => setNuevoClienteOpen(false)}
        onCreated={(cliente) => setClienteSeleccionado(cliente)}
      />
    </div>
  );
}
