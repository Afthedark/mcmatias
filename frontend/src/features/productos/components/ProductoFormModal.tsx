import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Camera, Package, Save, Trash2, Upload, X } from 'lucide-react';
import { productosApi } from '@/features/productos/api/productosApi';
import { CategorySearchSelect } from '@/features/productos/components/CategorySearchSelect';
import type { Producto } from '@/features/productos/types/producto.types';
import { CameraCaptureModal } from '@/shared/components/CameraCaptureModal';
import { showToast } from '@/shared/utils/alerts';
import { resolveMediaUrl } from '@/shared/utils/formatters';

interface ProductoFormModalProps {
  isOpen: boolean;
  editingProducto: Producto | null;
  sucursalId?: number | null;
  sucursalNombre?: string;
  onClose: () => void;
  onSaved: () => void;
}

function extractApiError(error: unknown): string {
  if (error instanceof AxiosError && error.response?.data) {
    const data = error.response.data;
    if (typeof data === 'string') return data;
    if (typeof data === 'object') {
      const messages = Object.entries(data as Record<string, unknown>).map(
        ([field, val]) =>
          `${field}: ${Array.isArray(val) ? val.join(', ') : String(val)}`,
      );
      if (messages.length > 0) return messages.join(' | ');
    }
  }
  return 'Error al guardar el producto.';
}

export function ProductoFormModal({
  isOpen,
  editingProducto,
  sucursalId,
  sucursalNombre,
  onClose,
  onSaved,
}: ProductoFormModalProps) {
  const [nombreProducto, setNombreProducto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [idCategoria, setIdCategoria] = useState<number | null>(null);
  const [categoriaLabel, setCategoriaLabel] = useState('');
  const [precioCompra, setPrecioCompra] = useState('');
  const [precio, setPrecio] = useState('');
  const [cantidad, setCantidad] = useState('0');
  const [stockIlimitado, setStockIlimitado] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [categoriaError, setCategoriaError] = useState(false);

  const isEditing = Boolean(editingProducto);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCategoriaError(false);
    setPhotoFile(null);
    setRemoveExistingPhoto(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (editingProducto) {
      setNombreProducto(editingProducto.nombre_producto || '');
      setDescripcion(editingProducto.descripcion || '');
      setCodigoBarras(editingProducto.codigo_barras || '');
      setIdCategoria(editingProducto.id_categoria ?? null);
      setCategoriaLabel(editingProducto.nombre_categoria || '');
      setPrecioCompra(
        editingProducto.precio_compra !== null &&
          editingProducto.precio_compra !== undefined
          ? String(editingProducto.precio_compra)
          : '',
      );
      setPrecio(String(editingProducto.precio ?? ''));
      setCantidad(String(editingProducto.stock_sucursal ?? 0));
      setStockIlimitado(Boolean(editingProducto.stock_ilimitado));
      setPhotoPreview(resolveMediaUrl(editingProducto.foto_producto));
    } else {
      setNombreProducto('');
      setDescripcion('');
      setCodigoBarras('');
      setIdCategoria(null);
      setCategoriaLabel('');
      setPrecioCompra('');
      setPrecio('');
      setCantidad('0');
      setStockIlimitado(false);
      setPhotoPreview(null);
    }
  }, [isOpen, editingProducto]);

  // Limpiar objectURL cuando se cambia foto local
  useEffect(() => {
    if (!photoFile) return;
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  // Cerrar con Escape
  useEffect(() => {
    if (!isOpen || cameraOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, cameraOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setRemoveExistingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (editingProducto?.foto_producto) {
      setRemoveExistingPhoto(true);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCategoriaError(false);

    if (!nombreProducto.trim()) {
      setErrorMsg('El nombre del producto es obligatorio.');
      return;
    }
    if (!idCategoria) {
      setCategoriaError(true);
      setErrorMsg('Debe seleccionar una categoría.');
      return;
    }
    if (precio === '' || Number(precio) < 0) {
      setErrorMsg('El precio de venta es obligatorio y debe ser válido.');
      return;
    }

    const formData = new FormData();
    formData.append('nombre_producto', nombreProducto.trim());
    formData.append('descripcion', descripcion.trim());
    formData.append('codigo_barras', codigoBarras.trim());
    formData.append('id_categoria', String(idCategoria));
    formData.append('precio', String(precio));
    formData.append('precio_compra', precioCompra !== '' ? String(precioCompra) : '0');
    formData.append('stock_ilimitado', stockIlimitado ? 'true' : 'false');

    if (!stockIlimitado) {
      const parsedQty = Number(cantidad === '' ? 0 : cantidad);
      if (Number.isNaN(parsedQty) || parsedQty < 0 || !Number.isInteger(parsedQty)) {
        setErrorMsg('La cantidad en stock debe ser un número entero mayor o igual a 0.');
        return;
      }
      formData.append('cantidad', String(parsedQty));
    }
    if (sucursalId) {
      formData.append('id_sucursal', String(sucursalId));
    }

    if (photoFile) {
      formData.append('foto_producto', photoFile);
    } else if (removeExistingPhoto) {
      formData.append('eliminar_foto', 'true');
    }

    setSaving(true);
    try {
      if (editingProducto) {
        await productosApi.update(editingProducto.id_producto, formData);
        showToast('Producto actualizado correctamente', 'success');
      } else {
        await productosApi.create(formData);
        showToast('Producto creado correctamente', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        onClick={() => {
          if (!saving) onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="producto-modal-title"
      >
        <div
          className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Package className="h-5 w-5" />
              </div>
              <h2
                id="producto-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                {isEditing ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Cerrar modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <form
            id="producto-form"
            onSubmit={handleSubmit}
            className="sidebar-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5"
          >
            <div>
              <label
                htmlFor="nombreProducto"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Nombre *
              </label>
              <input
                id="nombreProducto"
                type="text"
                required
                value={nombreProducto}
                onChange={(e) => setNombreProducto(e.target.value)}
                placeholder="Ej: Pantalla Samsung A54"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="descripcionProducto"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Descripción
              </label>
              <textarea
                id="descripcionProducto"
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Detalles técnicos o características..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="codigoBarras"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Código de Barras
              </label>
              <input
                id="codigoBarras"
                type="text"
                value={codigoBarras}
                onChange={(e) => setCodigoBarras(e.target.value)}
                placeholder="Opcional"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Categoría *
              </label>
              <CategorySearchSelect
                value={idCategoria}
                selectedLabel={categoriaLabel}
                hasError={categoriaError}
                onChange={(id, label) => {
                  setIdCategoria(id);
                  setCategoriaLabel(label);
                  setCategoriaError(false);
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="precioCompra"
                  className="mb-1.5 block text-sm font-medium text-slate-500 dark:text-slate-400"
                >
                  Precio Compra
                </label>
                <input
                  id="precioCompra"
                  type="number"
                  step="0.01"
                  min="0"
                  value={precioCompra}
                  onChange={(e) => setPrecioCompra(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="precioVenta"
                  className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200"
                >
                  Precio Venta *
                </label>
                <input
                  id="precioVenta"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="cantidadStock"
                  className="mb-1.5 block text-sm font-bold text-emerald-700 dark:text-emerald-400"
                >
                  Stock / Cantidad {!stockIlimitado && '*'}
                </label>
                {stockIlimitado ? (
                  <div className="flex h-[38px] items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-sm font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    ∞ Ilimitado
                  </div>
                ) : (
                  <input
                    id="cantidadStock"
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                )}
              </div>
            </div>

            <div className="-mt-1 flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-indigo-700 select-none dark:text-indigo-300">
                <input
                  type="checkbox"
                  checked={stockIlimitado}
                  onChange={(e) => setStockIlimitado(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Stock ilimitado (sin límite ni descuento de inventario)</span>
              </label>

              {!stockIlimitado && sucursalNombre && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sucursal:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {sucursalNombre}
                  </strong>
                </p>
              )}
            </div>

            {/* Foto + Cámara */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Foto del Producto
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  <Upload className="h-4 w-4" />
                  <span>{photoFile ? photoFile.name : 'Subir imagen'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Camera className="h-4 w-4" />
                  Tomar foto
                </button>

                {photoPreview && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar foto
                  </button>
                )}
              </div>

              {removeExistingPhoto && !photoPreview && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                  La foto actual se eliminará al guardar los cambios.
                </p>
              )}

              {photoPreview && (
                <div className="mt-3 flex justify-center">
                  <img
                    src={photoPreview}
                    alt="Vista previa del producto"
                    className="max-h-40 rounded-xl border border-slate-200 object-contain p-1 dark:border-slate-700"
                  />
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {errorMsg}
              </div>
            )}
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="producto-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>

      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => {
          setPhotoFile(file);
          setRemoveExistingPhoto(false);
        }}
        filePrefix="foto_producto"
      />
    </>
  );
}
