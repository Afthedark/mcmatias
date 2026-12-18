import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import axios, { AxiosError } from 'axios';
import {
  ArrowLeft,
  Banknote,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  QrCode,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '@/features/auth/context/AuthContext';
import { serviciosApi } from '@/features/servicios_tecnicos/api/serviciosApi';
import type {
  CategoriaServicioOption,
  ServicioTecnico,
  TecnicoOption,
  TipoPagoServicio,
} from '@/features/servicios_tecnicos/types/servicio.types';
import { NuevoClienteModal } from '@/features/ventas/components/NuevoClienteModal';
import type { ClienteOption } from '@/features/ventas/types/venta.types';
import { CameraCaptureModal } from '@/shared/components/CameraCaptureModal';
import { canPerformAction, ROLES } from '@/shared/rbac/permissions';
import { showErrorAlert, showToast } from '@/shared/utils/alerts';
import { formatCurrency, resolveMediaUrl } from '@/shared/utils/formatters';

interface ServicioFormViewProps {
  editingServicio: ServicioTecnico | null;
  onCancel: () => void;
  onSaved: (saved: ServicioTecnico, openPrint?: boolean) => void;
}

type PhotoSlot = 1 | 2 | 3;

export function ServicioFormView({
  editingServicio,
  onCancel,
  onSaved,
}: ServicioFormViewProps) {
  const { user } = useAuth();
  const canAssignTecnico = canPerformAction(user?.numero_rol, 'asignar_tecnico');
  const isEditing = Boolean(editingServicio);

  // Paso 1: Cliente
  const [clienteQuery, setClienteQuery] = useState('');
  const [clienteResults, setClienteResults] = useState<ClienteOption[]>([]);
  const [searchingClientes, setSearchingClientes] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<ClienteOption | null>(
      editingServicio
        ? {
            id_cliente: editingServicio.id_cliente,
            nombre_apellido: editingServicio.nombre_cliente || '',
            cedula_identidad: null,
            celular: editingServicio.celular_cliente,
            otro_numero_celular: null,
          }
        : null,
    );
  const [nuevoClienteOpen, setNuevoClienteOpen] = useState(false);
  const clienteAbortRef = useRef<AbortController | null>(null);

  // Paso 2: Dispositivo
  const [marca, setMarca] = useState(editingServicio?.marca_dispositivo || '');
  const [modelo, setModelo] = useState(
    editingServicio?.modelo_dispositivo || '',
  );

  // Paso 3: Detalles + Categoría (búsqueda backend) + Técnicos
  const [catQuery, setCatQuery] = useState('');
  const [catResults, setCatResults] = useState<CategoriaServicioOption[]>([]);
  const [catOpen, setCatOpen] = useState(false);
  const [catSeleccionada, setCatSeleccionada] =
    useState<CategoriaServicioOption | null>(
      editingServicio?.id_categoria
        ? {
            id_categoria: editingServicio.id_categoria,
            nombre_categoria: editingServicio.nombre_categoria || '',
            tipo: 'servicio',
          }
        : null,
    );
  const catAbortRef = useRef<AbortController | null>(null);

  const [costoEstimado, setCostoEstimado] = useState(
    editingServicio?.costo_estimado != null
      ? String(editingServicio.costo_estimado)
      : '',
  );
  const [insumos, setInsumos] = useState<
    Array<{ nombre: string; costo: string }>
  >(() => {
    if (editingServicio?.insumos && editingServicio.insumos.length > 0) {
      return editingServicio.insumos.map((item) => ({
        nombre: item.nombre,
        costo: String(item.costo ?? '0'),
      }));
    }
    const legacyRepuesto = Number(editingServicio?.costo_repuesto || 0);
    if (legacyRepuesto > 0) {
      return [{ nombre: 'Repuesto / Insumo', costo: String(legacyRepuesto) }];
    }
    return [];
  });
  const [adelanto, setAdelanto] = useState(
    editingServicio?.adelanto != null ? String(editingServicio.adelanto) : '',
  );
  const [tipoPago, setTipoPago] = useState<TipoPagoServicio>(() => {
    const raw = editingServicio?.tipo_pago;
    return raw === 'QR' || raw === 'Mixto' ? raw : 'Efectivo';
  });
  const [montoEfectivo, setMontoEfectivo] = useState(
    editingServicio?.monto_efectivo != null
      ? String(editingServicio.monto_efectivo)
      : '',
  );
  const [montoQr, setMontoQr] = useState(
    editingServicio?.monto_qr != null ? String(editingServicio.monto_qr) : '',
  );
  const [descripcion, setDescripcion] = useState(
    editingServicio?.descripcion_problema || '',
  );
  const [estado, setEstado] = useState(
    editingServicio?.estado || 'Recibido',
  );
  const [tecnicos, setTecnicos] = useState<TecnicoOption[]>([]);
  const [idTecnicoAsignado, setIdTecnicoAsignado] = useState<string>(
    editingServicio?.id_tecnico_asignado
      ? String(editingServicio.id_tecnico_asignado)
      : '',
  );

  // Paso 4: 3 Fotos + Cámara
  const [photoFiles, setPhotoFiles] = useState<Record<PhotoSlot, File | null>>({
    1: null,
    2: null,
    3: null,
  });
  const [photoPreviews, setPhotoPreviews] = useState<
    Record<PhotoSlot, string | null>
  >({
    1: resolveMediaUrl(editingServicio?.foto_1),
    2: resolveMediaUrl(editingServicio?.foto_2),
    3: resolveMediaUrl(editingServicio?.foto_3),
  });
  const [cameraSlot, setCameraSlot] = useState<PhotoSlot | null>(null);
  const [saving, setSaving] = useState(false);

  // Cargar técnicos si tiene permiso
  useEffect(() => {
    if (!canAssignTecnico) return;
    void serviciosApi
      .listTecnicos()
      .then(setTecnicos)
      .catch(() => setTecnicos([]));
  }, [canAssignTecnico]);

  // Búsqueda backend de clientes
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
        const res = await serviciosApi.searchClientes(term, controller.signal);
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

  // Búsqueda backend de categorías de servicio
  useEffect(() => {
    if (!catOpen) return;
    const timer = window.setTimeout(async () => {
      catAbortRef.current?.abort();
      const controller = new AbortController();
      catAbortRef.current = controller;
      try {
        const res = await serviciosApi.searchCategorias(
          catQuery,
          controller.signal,
        );
        setCatResults(res);
      } catch (err) {
        if (!axios.isCancel(err)) setCatResults([]);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      catAbortRef.current?.abort();
    };
  }, [catOpen, catQuery]);

  const setPhotoForSlot = (slot: PhotoSlot, file: File) => {
    setPhotoFiles((prev) => ({ ...prev, [slot]: file }));
    const url = URL.createObjectURL(file);
    setPhotoPreviews((prev) => ({ ...prev, [slot]: url }));
  };

  const clearPhotoForSlot = (slot: PhotoSlot) => {
    setPhotoFiles((prev) => ({ ...prev, [slot]: null }));
    setPhotoPreviews((prev) => ({ ...prev, [slot]: null }));
  };

  const handleFileInput = (slot: PhotoSlot) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPhotoForSlot(slot, file);
  };

  const costoNum = Number(costoEstimado || 0);
  const repuestoNum = insumos.reduce(
    (acc, item) => acc + Number(item.costo || 0),
    0,
  );
  const utilidadNum = costoNum - repuestoNum;

  const handleAddInsumo = () => {
    setInsumos((prev) => [...prev, { nombre: '', costo: '' }]);
  };

  const handleUpdateInsumo = (
    index: number,
    field: 'nombre' | 'costo',
    value: string,
  ) => {
    setInsumos((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleRemoveInsumo = (index: number) => {
    setInsumos((prev) => prev.filter((_, idx) => idx !== index));
  };
  const efectivoNum = Number(montoEfectivo || 0);
  const qrNum = Number(montoQr || 0);
  const adelantoNum =
    tipoPago === 'Mixto' ? efectivoNum + qrNum : Number(adelanto || 0);
  const saldoNum = Math.max(0, costoNum - adelantoNum);

  const handleTipoPagoChange = (nuevoTipo: TipoPagoServicio) => {
    setTipoPago(nuevoTipo);
    if (nuevoTipo === 'Mixto' && montoEfectivo === '' && montoQr === '' && Number(adelanto || 0) > 0) {
      setMontoEfectivo(adelanto);
      setMontoQr('0');
    } else if (nuevoTipo !== 'Mixto' && tipoPago === 'Mixto') {
      setAdelanto(adelantoNum > 0 ? String(adelantoNum) : '');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!clienteSeleccionado) {
      showToast('Debe seleccionar un cliente', 'warning');
      return;
    }
    if (tipoPago === 'Mixto' && (efectivoNum < 0 || qrNum < 0)) {
      showToast('Los montos de pago no pueden ser negativos', 'warning');
      return;
    }
    if (adelantoNum > costoNum && costoNum > 0) {
      showToast(
        tipoPago === 'Mixto'
          ? 'La suma de Efectivo + QR no puede superar el costo estimado'
          : 'El adelanto no puede ser mayor al costo estimado',
        'warning',
      );
      return;
    }

    const formData = new FormData();
    formData.append('id_cliente', String(clienteSeleccionado.id_cliente));
    formData.append('marca_dispositivo', marca.trim());
    formData.append('modelo_dispositivo', modelo.trim());
    formData.append('descripcion_problema', descripcion.trim());

    if (catSeleccionada) {
      formData.append('id_categoria', String(catSeleccionada.id_categoria));
    }
    const validInsumos: Array<{ nombre: string; costo: number }> = [];
    for (const item of insumos) {
      const nombreTrim = item.nombre.trim();
      const costoRaw = item.costo.trim();
      if (!nombreTrim && !costoRaw) {
        continue;
      }
      if (!nombreTrim) {
        await Swal.fire(
          'Insumo incompleto',
          'Cada insumo o repuesto agregado debe tener un nombre.',
          'warning',
        );
        return;
      }
      const costoVal = Number(costoRaw || 0);
      if (Number.isNaN(costoVal) || costoVal < 0) {
        await Swal.fire(
          'Costo inválido',
          `El costo del insumo "${nombreTrim}" debe ser mayor o igual a 0.`,
          'warning',
        );
        return;
      }
      validInsumos.push({ nombre: nombreTrim, costo: costoVal });
    }

    if (costoEstimado !== '') {
      formData.append('costo_estimado', String(costoEstimado));
    }
    formData.append('insumos_json', JSON.stringify(validInsumos));
    formData.append('adelanto', String(adelantoNum));
    formData.append('tipo_pago', tipoPago);
    if (tipoPago === 'Mixto') {
      formData.append('monto_efectivo', String(efectivoNum));
      formData.append('monto_qr', String(qrNum));
    } else if (tipoPago === 'QR') {
      formData.append('monto_efectivo', '0');
      formData.append('monto_qr', String(adelantoNum));
    } else {
      formData.append('monto_efectivo', String(adelantoNum));
      formData.append('monto_qr', '0');
    }

    if (isEditing) {
      formData.append('estado', estado);
    }
    if (canAssignTecnico && idTecnicoAsignado) {
      formData.append('id_tecnico_asignado', idTecnicoAsignado);
    }

    ([1, 2, 3] as const).forEach((slot) => {
      const file = photoFiles[slot];
      if (file) {
        formData.append(`foto_${slot}`, file);
      }
    });

    setSaving(true);
    try {
      if (editingServicio) {
        const updated = await serviciosApi.update(
          editingServicio.id_servicio,
          formData,
        );
        showToast('Servicio técnico actualizado correctamente', 'success');
        onSaved(updated, false);
      } else {
        const created = await serviciosApi.create(formData);
        const isDark = document.documentElement.classList.contains('dark');
        const res = await Swal.fire({
          icon: 'success',
          title: '¡Orden registrada!',
          html: `<p style="font-size:0.95rem;">Orden de servicio <strong>${created.numero_servicio}</strong> creada correctamente.</p>`,
          showCancelButton: true,
          confirmButtonColor: '#2563eb',
          cancelButtonColor: '#64748b',
          confirmButtonText: 'Imprimir Orden',
          cancelButtonText: 'Volver a Lista',
          background: isDark ? '#1e293b' : '#ffffff',
          color: isDark ? '#f1f5f9' : '#1e293b',
        });
        onSaved(created, res.isConfirmed);
      }
    } catch (err) {
      let msg = 'Error al guardar el servicio técnico.';
      if (err instanceof AxiosError && err.response?.data) {
        const data = err.response.data;
        if (typeof data === 'object') {
          const parts = Object.values(data as Record<string, unknown>).flatMap(
            (v) => (Array.isArray(v) ? v.map(String) : [String(v)]),
          );
          if (parts.length > 0) msg = parts.join(' ');
        }
      }
      showErrorAlert('Error al guardar', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <Wrench className="h-6 w-6 text-blue-600" />
            {isEditing
              ? `Editar Servicio ${editingServicio?.numero_servicio}`
              : 'Nuevo Servicio Técnico'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Complete los 4 pasos para registrar o actualizar la orden de servicio
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </button>
      </div>

      <form
        id="servicio-tecnico-form"
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
      >
        {/* Columna Izquierda: 4 Pasos */}
        <div className="space-y-5 lg:col-span-8">
          {/* Paso 1: Cliente */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                1
              </span>
              Seleccionar Cliente *
            </h2>

            {clienteSeleccionado ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <div className="flex items-center gap-3">
                  <UserCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {clienteSeleccionado.nombre_apellido}
                    </p>
                    {clienteSeleccionado.celular && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Cel: {clienteSeleccionado.celular}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClienteSeleccionado(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <X className="h-3.5 w-3.5" />
                  Cambiar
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
                      placeholder="Buscar por nombre, CI o celular (mín. 2 letras)..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setNuevoClienteOpen(true)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
                  >
                    <UserPlus className="h-4 w-4" />
                    Nuevo Cliente
                  </button>
                </div>

                {clienteQuery.trim().length >= 2 && (
                  <div className="absolute right-0 left-0 z-30 mt-1.5 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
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
                          className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-2.5 text-left text-sm last:border-b-0 hover:bg-blue-50/60 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {c.nombre_apellido}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {c.celular || c.cedula_identidad || ''}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Paso 2: Dispositivo */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                2
              </span>
              Información del Dispositivo
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="srvMarca"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Marca
                </label>
                <input
                  id="srvMarca"
                  type="text"
                  value={marca}
                  onChange={(e) => setMarca(e.target.value)}
                  placeholder="Ej: Apple, Samsung, HP..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="srvModelo"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Modelo
                </label>
                <input
                  id="srvModelo"
                  type="text"
                  value={modelo}
                  onChange={(e) => setModelo(e.target.value)}
                  placeholder="Ej: iPhone 14, Galaxy S23..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Paso 3: Detalles del Servicio */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                3
              </span>
              Detalles del Servicio
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Tipo de Servicio (búsqueda backend) */}
              <div className="relative">
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Tipo de Servicio
                </label>
                {catSeleccionada ? (
                  <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-200">
                    <span className="truncate">
                      {catSeleccionada.nombre_categoria}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCatSeleccionada(null);
                        setCatQuery('');
                      }}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      value={catQuery}
                      onFocus={() => setCatOpen(true)}
                      onBlur={() => window.setTimeout(() => setCatOpen(false), 180)}
                      onChange={(e) => setCatQuery(e.target.value)}
                      placeholder="Buscar tipo de servicio..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    {catOpen && (
                      <div className="absolute right-0 left-0 z-30 mt-1 max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
                        {catResults.length === 0 ? (
                          <p className="p-2.5 text-center text-xs text-slate-400">
                            Sin resultados
                          </p>
                        ) : (
                          catResults.map((c) => (
                            <button
                              key={c.id_categoria}
                              type="button"
                              onMouseDown={() => {
                                setCatSeleccionada(c);
                                setCatOpen(false);
                              }}
                              className="block w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              {c.nombre_categoria}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/40">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Insumos / Repuestos Utilizados (Opcional)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Registra 1 o varios insumos con su costo interno (no se imprime en la boleta).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddInsumo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar Insumo
                  </button>
                </div>

                {insumos.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Sin insumos registrados (costo de repuestos: Bs 0.00). Haz clic en &quot;Agregar Insumo&quot; si el equipo requiere repuestos.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {insumos.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-2 sm:flex-row sm:items-center"
                      >
                        <input
                          type="text"
                          value={item.nombre}
                          onChange={(e) =>
                            handleUpdateInsumo(idx, 'nombre', e.target.value)
                          }
                          placeholder="Nombre del insumo / repuesto (ej. Pantalla OLED)"
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <div className="flex items-center gap-2">
                          <div className="relative w-32">
                            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                              Bs
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.costo}
                              onChange={(e) =>
                                handleUpdateInsumo(idx, 'costo', e.target.value)
                              }
                              placeholder="0.00"
                              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-7 pr-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveInsumo(idx)}
                            title="Quitar insumo"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-900/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-end pt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Total Insumos: Bs {repuestoNum.toFixed(2)}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="srvCosto"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Monto a Cobrar al Cliente (Bs)
                </label>
                <input
                  id="srvCosto"
                  type="number"
                  step="0.01"
                  min="0"
                  value={costoEstimado}
                  onChange={(e) => setCostoEstimado(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <p
                  className={[
                    'mt-1 text-xs font-semibold',
                    utilidadNum >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400',
                  ].join(' ')}
                >
                  Utilidad estimada: Bs {utilidadNum.toFixed(2)}
                </p>
              </div>

              {tipoPago !== 'Mixto' && (
                <div>
                  <label
                    htmlFor="srvAdelanto"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Adelanto / A Cuenta (Bs)
                  </label>
                  <input
                    id="srvAdelanto"
                    type="number"
                    step="0.01"
                    min="0"
                    value={adelanto}
                    onChange={(e) => setAdelanto(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}

              {/* Método de Pago: Efectivo / QR / Mixto */}
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Método de Pago
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'Efectivo', label: 'Efectivo', icon: Banknote },
                      { id: 'QR', label: 'QR', icon: QrCode },
                      { id: 'Mixto', label: 'Pago Mixto', icon: Wallet },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = tipoPago === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleTipoPagoChange(opt.id)}
                        className={[
                          'flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-xs font-bold transition',
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                        ].join(' ')}
                      >
                        <Icon className="h-4 w-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {tipoPago === 'Mixto' && (
                <>
                  <div>
                    <label
                      htmlFor="srvMontoEfectivo"
                      className="mb-1.5 block text-sm font-medium text-emerald-700 dark:text-emerald-400"
                    >
                      Monto en Efectivo (Bs)
                    </label>
                    <input
                      id="srvMontoEfectivo"
                      type="number"
                      step="0.01"
                      min="0"
                      value={montoEfectivo}
                      onChange={(e) => setMontoEfectivo(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="srvMontoQr"
                      className="mb-1.5 block text-sm font-medium text-cyan-700 dark:text-cyan-400"
                    >
                      Monto por QR (Bs)
                    </label>
                    <input
                      id="srvMontoQr"
                      type="number"
                      step="0.01"
                      min="0"
                      value={montoQr}
                      onChange={(e) => setMontoQr(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </>
              )}

              {canAssignTecnico && (
                <div>
                  <label
                    htmlFor="srvTecnico"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Técnico Asignado
                  </label>
                  <select
                    id="srvTecnico"
                    value={idTecnicoAsignado}
                    onChange={(e) => setIdTecnicoAsignado(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="">Sin asignar</option>
                    {tecnicos.map((t) => (
                      <option key={t.id_usuario} value={t.id_usuario}>
                        {t.nombre_apellido}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isEditing && (
                <div>
                  <label
                    htmlFor="srvEstado"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Estado del Servicio
                  </label>
                  <select
                    id="srvEstado"
                    value={estado}
                    onChange={(e) => setEstado(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {user?.numero_rol === ROLES.SUPER_ADMIN ? (
                      <>
                        <option value="Recibido">Recibido</option>
                        <option value="En Reparación">En Reparación</option>
                        <option value="Para Retirar">Para Retirar (Terminado)</option>
                        <option value="Entregado">Entregado</option>
                      </>
                    ) : (
                      <>
                        {editingServicio?.estado === 'Recibido' && (
                          <>
                            <option value="Recibido">Recibido</option>
                            <option value="En Reparación">En Reparación</option>
                          </>
                        )}
                        {editingServicio?.estado === 'En Reparación' && (
                          <>
                            <option value="En Reparación">En Reparación</option>
                            <option value="Para Retirar">Para Retirar (Terminado)</option>
                          </>
                        )}
                        {editingServicio?.estado === 'Para Retirar' && (
                          <>
                            <option value="Para Retirar">Para Retirar (Terminado)</option>
                            {Number(editingServicio.saldo || 0) <= 0 && (
                              <option value="Entregado">Entregado</option>
                            )}
                          </>
                        )}
                        {editingServicio?.estado === 'Entregado' && (
                          <option value="Entregado">Entregado</option>
                        )}
                      </>
                    )}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {user?.numero_rol === ROLES.SUPER_ADMIN
                      ? 'Super Administrador: puedes mover el estado hacia adelante o atrás libremente.'
                      : 'Flujo secuencial: Recibido → En Reparación → Para Retirar → Cobro y Entrega en caja.'}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="srvDescripcion"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Descripción del Problema
              </label>
              <textarea
                id="srvDescripcion"
                rows={4}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Describe la falla o problema del dispositivo..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Paso 4: 3 Fotos del Problema */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                4
              </span>
              Fotos del Problema (Opcional)
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {([1, 2, 3] as const).map((slot) => (
                <div
                  key={slot}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Foto {slot}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <Upload className="h-3.5 w-3.5" />
                      Subir
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileInput(slot)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setCameraSlot(slot)}
                      className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      title="Tomar foto"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                    {photoPreviews[slot] && (
                      <button
                        type="button"
                        onClick={() => clearPhotoForSlot(slot)}
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                        title="Quitar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {photoPreviews[slot] && (
                    <img
                      src={photoPreviews[slot] ?? ''}
                      alt={`Vista previa foto ${slot}`}
                      className="mt-2.5 h-28 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Resumen Sticky */}
        <div className="lg:col-span-4">
          <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <ClipboardCheck className="h-5 w-5 text-blue-600" />
              Resumen del Servicio
            </h2>

            <div className="space-y-2.5 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cliente
                </p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {clienteSeleccionado?.nombre_apellido || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dispositivo
                </p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {[marca.trim(), modelo.trim()].filter(Boolean).join(' ') || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Categoría
                </p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {catSeleccionada?.nombre_categoria || '-'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Método de Pago:
                </span>
                <strong className="text-slate-900 dark:text-slate-100">
                  {tipoPago}
                </strong>
              </div>
              {tipoPago === 'Mixto' && (
                <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>Efectivo:</span>
                    <strong>{formatCurrency(efectivoNum)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>QR:</span>
                    <strong>{formatCurrency(qrNum)}</strong>
                  </div>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Costo:</span>
                <strong className="text-slate-900 dark:text-slate-100">
                  {formatCurrency(costoNum)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Adelanto:
                </span>
                <strong className="text-blue-600 dark:text-blue-400">
                  {formatCurrency(adelantoNum)}
                </strong>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-800">
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  Saldo:
                </span>
                <span className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
                  {formatCurrency(saldoNum)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="submit"
                disabled={saving || !clienteSeleccionado}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? 'Guardando...'
                  : isEditing
                    ? 'Guardar Cambios'
                    : 'Guardar Servicio'}
              </button>
              <button
                type="button"
                onClick={onCancel}
                disabled={saving}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </form>

      <NuevoClienteModal
        isOpen={nuevoClienteOpen}
        onClose={() => setNuevoClienteOpen(false)}
        onCreated={(cliente) => setClienteSeleccionado(cliente)}
      />

      <CameraCaptureModal
        isOpen={cameraSlot !== null}
        onClose={() => setCameraSlot(null)}
        onCapture={(file) => {
          if (cameraSlot) setPhotoForSlot(cameraSlot, file);
        }}
        filePrefix={`foto_servicio_${cameraSlot ?? 1}`}
      />
    </div>
  );
}
