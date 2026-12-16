import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Search, X } from 'lucide-react';
import type { Almacen } from '@/features/almacenes/types/almacen.types';
import { productosApi } from '@/features/productos/api/productosApi';
import type { Producto } from '@/features/productos/types/producto.types';
import { movimientosApi } from '@/features/reportes_inventario/api/movimientosApi';
import type { OperacionInventarioModo } from '@/features/reportes_inventario/types/movimientos.types';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import type { ApiErrorPayload } from '@/shared/types/api.types';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';

interface MovimientoFormModalProps {
  mode: OperacionInventarioModo | null;
  isSuperAdmin: boolean;
  userSucursalId: number | null;
  sucursales: Sucursal[];
  almacenes: Almacen[];
  onClose: () => void;
  onSaved: () => void;
}

const TITLES: Record<OperacionInventarioModo, string> = {
  ingreso: 'Registrar Ingreso de Mercadería',
  transferencia: 'Cambio de Almacén (Misma Sucursal)',
  ajuste: 'Ajuste de Inventario',
};

export function MovimientoFormModal({
  mode,
  isSuperAdmin,
  userSucursalId,
  sucursales,
  almacenes,
  onClose,
  onSaved,
}: MovimientoFormModalProps) {
  const [productSearch, setProductSearch] = useState('');
  const [productos, setProductos] = useState<Producto[]>([]);
  const [selectedProducto, setSelectedProducto] = useState<Producto | null>(
    null,
  );
  const [sucursalId, setSucursalId] = useState<string>(
    userSucursalId ? String(userSucursalId) : '',
  );
  const [almacenOrigenId, setAlmacenOrigenId] = useState<string>('');
  const [almacenDestinoId, setAlmacenDestinoId] = useState<string>('');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [referencia, setReferencia] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveSucursalId = isSuperAdmin
    ? sucursalId
      ? Number(sucursalId)
      : null
    : userSucursalId;

  const almacenesSucursal = almacenes.filter((a) =>
    effectiveSucursalId ? a.id_sucursal === effectiveSucursalId : true,
  );

  useEffect(() => {
    if (!mode) return;
    setProductSearch('');
    setSelectedProducto(null);
    setCantidad('');
    setMotivo('');
    setReferencia('');
    const initSuc = userSucursalId ? String(userSucursalId) : '';
    setSucursalId(initSuc);

    const sucAlms = almacenes.filter((a) =>
      userSucursalId ? a.id_sucursal === userSucursalId : true,
    );
    const principal = sucAlms.find((a) => a.es_principal) ?? sucAlms[0];
    setAlmacenOrigenId(principal ? String(principal.id_almacen) : '');
    setAlmacenDestinoId('');
  }, [mode, userSucursalId, almacenes]);

  useEffect(() => {
    if (!mode) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      productosApi
        .list({
          page: 1,
          search: productSearch.trim(),
          idSucursal: effectiveSucursalId ?? undefined,
          signal: controller.signal,
        })
        .then((res) => {
          setProductos(res.results.filter((p) => !p.stock_ilimitado));
        })
        .catch(() => {
          // Silencioso si cancelado
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, productSearch, effectiveSucursalId]);

  if (!mode) return null;

  const handleChangeSucursal = (newSucId: string) => {
    setSucursalId(newSucId);
    const numeric = newSucId ? Number(newSucId) : null;
    const list = almacenes.filter((a) =>
      numeric ? a.id_sucursal === numeric : true,
    );
    const principal = list.find((a) => a.es_principal) ?? list[0];
    setAlmacenOrigenId(principal ? String(principal.id_almacen) : '');
    setAlmacenDestinoId('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProducto) {
      showToast('Selecciona un producto', 'warning');
      return;
    }
    const numCantidad = Number(cantidad);
    if (
      cantidad.trim() === '' ||
      Number.isNaN(numCantidad) ||
      !Number.isInteger(numCantidad)
    ) {
      showToast('Ingresa una cantidad entera válida', 'warning');
      return;
    }
    if (!motivo.trim()) {
      showToast('El motivo es obligatorio', 'warning');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'ingreso') {
        await movimientosApi.registrarIngreso({
          id_producto: selectedProducto.id_producto,
          cantidad: numCantidad,
          motivo: motivo.trim(),
          referencia: referencia.trim() || undefined,
          ...(effectiveSucursalId ? { id_sucursal: effectiveSucursalId } : {}),
          ...(almacenOrigenId ? { id_almacen: Number(almacenOrigenId) } : {}),
        });
        showToast('Ingreso de stock registrado', 'success');
      } else if (mode === 'ajuste') {
        await movimientosApi.ajustarInventario({
          id_producto: selectedProducto.id_producto,
          nueva_cantidad: numCantidad,
          motivo: motivo.trim(),
          referencia: referencia.trim() || undefined,
          ...(effectiveSucursalId ? { id_sucursal: effectiveSucursalId } : {}),
          ...(almacenOrigenId ? { id_almacen: Number(almacenOrigenId) } : {}),
        });
        showToast('Ajuste de inventario registrado', 'success');
      } else {
        if (!almacenOrigenId || !almacenDestinoId) {
          showToast('Selecciona almacén origen y almacén destino', 'warning');
          setSaving(false);
          return;
        }
        await movimientosApi.transferir({
          id_producto: selectedProducto.id_producto,
          cantidad: numCantidad,
          id_almacen_origen: Number(almacenOrigenId),
          id_almacen_destino: Number(almacenDestinoId),
          motivo: motivo.trim(),
          referencia: referencia.trim() || undefined,
        });
        showToast('Cambio de almacén realizado correctamente', 'success');
      }

      onSaved();
      onClose();
    } catch (err) {
      let msg = 'No se pudo completar la operación.';
      if (err instanceof AxiosError) {
        const data = err.response?.data as ApiErrorPayload | undefined;
        if (data?.error) msg = String(data.error);
        else if (data?.detail) msg = String(data.detail);
      }
      showErrorAlert('Error en inventario', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {TITLES[mode]}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {isSuperAdmin && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sucursal *
              </label>
              <select
                required
                value={sucursalId}
                onChange={(e) => handleChangeSucursal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Selecciona una sucursal</option>
                {sucursales.map((s) => (
                  <option key={s.id_sucursal} value={s.id_sucursal}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div
            className={
              mode === 'transferencia'
                ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
                : ''
            }
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {mode === 'transferencia' ? 'Almacén Origen *' : 'Almacén *'}
              </label>
              <select
                required
                value={almacenOrigenId}
                onChange={(e) => {
                  setAlmacenOrigenId(e.target.value);
                  if (e.target.value === almacenDestinoId) {
                    setAlmacenDestinoId('');
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Selecciona almacén</option>
                {almacenesSucursal.map((a) => (
                  <option key={a.id_almacen} value={a.id_almacen}>
                    {a.nombre}
                    {a.es_principal ? ' (Principal)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'transferencia' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Almacén Destino (Misma Sucursal) *
                </label>
                <select
                  required
                  value={almacenDestinoId}
                  onChange={(e) => setAlmacenDestinoId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">Selecciona almacén destino</option>
                  {almacenesSucursal
                    .filter((a) => String(a.id_almacen) !== almacenOrigenId)
                    .map((a) => (
                      <option key={a.id_almacen} value={a.id_almacen}>
                        {a.nombre}
                        {a.es_principal ? ' (Principal)' : ''}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {mode === 'transferencia' && almacenesSucursal.length < 2 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Necesitas al menos 2 almacenes activos en esta sucursal para
              realizar un cambio de almacén. Créalo en el módulo{' '}
              <strong>Almacenes</strong>.
            </p>
          )}

          {/* Selector de Producto con búsqueda backend */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Producto *
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Buscar producto por nombre o código..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="mt-2 max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
              {productos.length === 0 ? (
                <p className="p-3 text-center text-xs text-slate-400">
                  No se encontraron productos con stock contable.
                </p>
              ) : (
                productos.map((prod) => {
                  const isSelected =
                    selectedProducto?.id_producto === prod.id_producto;
                  return (
                    <button
                      key={prod.id_producto}
                      type="button"
                      onClick={() => setSelectedProducto(prod)}
                      className={[
                        'flex w-full items-center justify-between px-3 py-2 text-left text-xs transition',
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800',
                      ].join(' ')}
                    >
                      <span className="truncate font-medium">
                        {prod.nombre_producto}
                      </span>
                      <span
                        className={[
                          'ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
                        ].join(' ')}
                      >
                        Stock sucursal: {prod.stock_sucursal ?? 0}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {mode === 'ajuste'
                  ? 'Nuevo Stock Físico Real *'
                  : 'Cantidad *'}
              </label>
              <input
                type="number"
                step="1"
                min={mode === 'ajuste' ? '0' : '1'}
                required
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Referencia / Documento (Opcional)
              </label>
              <input
                type="text"
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                placeholder="Ej: FAC-450, GUIA-12"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Motivo / Nota *
            </label>
            <textarea
              rows={2}
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Describe el motivo del movimiento..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Confirmar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
