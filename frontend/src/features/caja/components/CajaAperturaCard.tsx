import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Calculator,
  CheckCircle2,
  Clock,
  Landmark,
  Lock,
  PlayCircle,
  QrCode,
  Store,
  User,
  Wallet,
} from 'lucide-react';
import { RegistrarEgresoModal } from '@/features/caja/components/RegistrarEgresoModal';
import { RegistrarIngresoModal } from '@/features/caja/components/RegistrarIngresoModal';
import type { UserProfile } from '@/features/auth/types/auth.types';
import type {
  CajaEstadoActual,
  CajaInicio,
  CajaInicioCreatePayload,
} from '@/features/caja/types/caja.types';
import type { Sucursal } from '@/features/sucursales/types/sucursal.types';
import { Loader } from '@/shared/components/Loader';
import { showToast } from '@/shared/utils/alerts';
import { formatCurrency, formatDateTime } from '@/shared/utils/formatters';

interface CajaAperturaCardProps {
  user: UserProfile | null;
  isSuperAdmin: boolean;
  sucursales: Sucursal[];
  selectedSucursalId: string;
  onSelectSucursal: (sucursalId: string) => void;
  estadoActual: CajaEstadoActual;
  loadingEstado: boolean;
  submitting: boolean;
  onAbrirCaja: (payload: CajaInicioCreatePayload) => Promise<boolean>;
  onCerrarCaja: (
    caja: CajaInicio,
    montoCierre: number,
    observaciones?: string,
  ) => Promise<void>;
  onEgresoCreated: () => void;
}

const QUICK_AMOUNTS = [0, 100, 200, 500];

export function CajaAperturaCard({
  user,
  isSuperAdmin,
  sucursales,
  selectedSucursalId,
  onSelectSucursal,
  estadoActual,
  loadingEstado,
  submitting,
  onAbrirCaja,
  onCerrarCaja,
  onEgresoCreated,
}: CajaAperturaCardProps) {
  const [montoInicial, setMontoInicial] = useState('');
  const [montoInicialQr, setMontoInicialQr] = useState('');
  const [montoInicialTransf, setMontoInicialTransf] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [montoCierre, setMontoCierre] = useState('');
  const [obsCierre, setObsCierre] = useState('');
  const [egresoModalOpen, setEgresoModalOpen] = useState(false);
  const [ingresoModalOpen, setIngresoModalOpen] = useState(false);

  const handleAbrir = async (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(montoInicial);
    const qrNum = montoInicialQr.trim() === '' ? 0 : Number(montoInicialQr);
    const transfNum =
      montoInicialTransf.trim() === '' ? 0 : Number(montoInicialTransf);

    if (montoInicial.trim() === '' || Number.isNaN(numeric) || numeric < 0) {
      showToast('Ingresa un monto inicial en efectivo válido (0 o mayor)', 'warning');
      return;
    }
    if (Number.isNaN(qrNum) || qrNum < 0) {
      showToast('El saldo inicial en Banca Móvil / QR no puede ser negativo', 'warning');
      return;
    }
    if (Number.isNaN(transfNum) || transfNum < 0) {
      showToast('El saldo inicial en Transferencia / Banco no puede ser negativo', 'warning');
      return;
    }

    const ok = await onAbrirCaja({
      monto_inicial: numeric,
      monto_inicial_qr: qrNum,
      monto_inicial_transferencia: transfNum,
      observaciones: observaciones.trim() || undefined,
    });
    if (ok) {
      setMontoInicial('');
      setMontoInicialQr('');
      setMontoInicialTransf('');
      setObservaciones('');
    }
  };

  const handleCerrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!estadoActual.caja) return;
    const numeric = Number(montoCierre);
    if (montoCierre.trim() === '' || Number.isNaN(numeric) || numeric < 0) {
      showToast(
        'Debes ingresar el dinero físico contado para realizar el arqueo',
        'warning',
      );
      return;
    }
    await onCerrarCaja(estadoActual.caja, numeric, obsCierre);
    setMontoCierre('');
    setObsCierre('');
  };

  if (loadingEstado) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <Loader message="Verificando estado de caja..." />
      </div>
    );
  }

  const resumen = estadoActual.resumen;
  const esperado = resumen?.efectivo_esperado ?? Number(estadoActual.caja?.monto_inicial ?? 0);
  const fisicoParsed = montoCierre.trim() !== '' ? Number(montoCierre) : null;
  const diferenciaPreview =
    fisicoParsed !== null && !Number.isNaN(fisicoParsed)
      ? fisicoParsed - esperado
      : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <Wallet className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {estadoActual.abierta
                ? 'Jornada Iniciada — Caja Abierta & Arqueo'
                : 'Apertura de Caja (Inicio de Jornada)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {estadoActual.abierta
                ? 'Todas las órdenes de la sucursal se registran en esta caja y se cotejan al cierre'
                : 'Registro realizado a primera hora por el encargado de sucursal'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!estadoActual.abierta && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              Pendiente de Apertura
            </span>
          )}
          {isSuperAdmin && sucursales.length > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800">
            <Store className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <select
              value={selectedSucursalId}
              onChange={(e) => onSelectSucursal(e.target.value)}
              aria-label="Seleccionar sucursal"
              className="bg-transparent text-sm font-medium text-slate-800 outline-none dark:text-slate-100"
            >
              {sucursales.map((s) => (
                <option
                  key={s.id_sucursal}
                  value={String(s.id_sucursal)}
                  className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                >
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            title="Sucursal bloqueada según asignación del usuario"
          >
            <Lock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <Store className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span>{user?.nombre_sucursal || 'Sucursal Asignada'}</span>
          </div>
        )}
        </div>
      </div>

      {estadoActual.abierta && estadoActual.caja ? (
        <div className="space-y-5 p-5">
          {/* Info de Apertura */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" />
                CAJA ABIERTA (#{estadoActual.caja.id_caja})
              </span>
              {resumen && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                    Órdenes en caja: {resumen.cantidad_ventas} ventas •{' '}
                    {resumen.cantidad_servicios} servicios •{' '}
                    {resumen.cantidad_ingresos ?? 0} ingresos •{' '}
                    {resumen.cantidad_egresos} egresos
                  </span>
                  <button
                    type="button"
                    onClick={() => setIngresoModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    Registrar Ingreso
                  </button>
                  <button
                    type="button"
                    onClick={() => setEgresoModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Registrar Egreso
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Encargado
                  </p>
                  <p className="font-semibold">
                    {estadoActual.caja.nombre_usuario}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hora de Apertura
                  </p>
                  <p className="font-semibold">
                    {formatDateTime(estadoActual.caja.hora_apertura)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Saldos Iniciales (Efec. / QR / Transf.)
                  </p>
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {formatCurrency(estadoActual.caja.monto_inicial)}
                    {(Number(estadoActual.caja.monto_inicial_qr || 0) > 0 ||
                      Number(estadoActual.caja.monto_inicial_transferencia || 0) > 0) && (
                      <span className="ml-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        • QR: {formatCurrency(estadoActual.caja.monto_inicial_qr || 0)} • Transf:{' '}
                        {formatCurrency(estadoActual.caja.monto_inicial_transferencia || 0)}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Arqueo en tiempo real */}
          {resumen && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  <Calculator className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Resumen de Movimientos (Sistema)
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Monto Inicial (Apertura)</span>
                    <span className="font-semibold">
                      {formatCurrency(resumen.monto_inicial)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Ventas en Efectivo</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      + {formatCurrency(resumen.ventas_efectivo)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Servicios Técnicos en Efectivo</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      + {formatCurrency(resumen.servicios_efectivo)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Ingresos Manuales (Cambio / Vueltos)</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      + {formatCurrency(resumen.ingresos_efectivo ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Egresos de Caja en Efectivo</span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      - {formatCurrency(resumen.egresos_efectivo)}
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 dark:border-slate-700">
                    <div className="flex justify-between text-base font-bold text-slate-900 dark:text-slate-100">
                      <span>Efectivo Esperado en Caja</span>
                      <span className="text-blue-600 dark:text-blue-400">
                        {formatCurrency(resumen.efectivo_esperado)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 space-y-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-200">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <QrCode className="h-3.5 w-3.5" />
                        Banca Móvil / QR (Inicial + Movimientos)
                      </span>
                      <span className="font-bold">
                        {formatCurrency(resumen.total_qr)}
                      </span>
                    </div>
                    {Number(resumen.monto_inicial_qr || 0) > 0 && (
                      <div className="flex justify-between text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                        <span>Saldo inicial QR incluido:</span>
                        <span>{formatCurrency(resumen.monto_inicial_qr || 0)}</span>
                      </div>
                    )}
                    {Number(resumen.monto_inicial_transferencia || 0) > 0 && (
                      <div className="flex justify-between border-t border-indigo-200/70 pt-1 text-[11px] font-medium dark:border-indigo-500/20">
                        <span>Saldo inicial Transferencia / Banco:</span>
                        <span>{formatCurrency(resumen.monto_inicial_transferencia || 0)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Formulario de Cotejo Físico y Cierre */}
              <form
                onSubmit={handleCerrar}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                    <Lock className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                    Cotejo con Dinero Físico (Arqueo)
                  </h3>

                  <div>
                    <label
                      htmlFor="montoCierreFisico"
                      className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      Dinero Físico Contado en Caja (Bs) *
                    </label>
                    <input
                      id="montoCierreFisico"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="0.00"
                      value={montoCierre}
                      onChange={(e) => setMontoCierre(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-bold text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>

                  {diferenciaPreview !== null && (
                    <div
                      className={[
                        'rounded-lg px-3 py-2 text-xs font-bold',
                        Math.abs(diferenciaPreview) < 0.01
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : diferenciaPreview > 0
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
                      ].join(' ')}
                    >
                      {Math.abs(diferenciaPreview) < 0.01
                        ? 'Cuadra exacto (Diferencia: Bs 0.00)'
                        : diferenciaPreview > 0
                          ? `Sobrante en caja: +${formatCurrency(diferenciaPreview)}`
                          : `Faltante en caja: -${formatCurrency(Math.abs(diferenciaPreview))}`}
                    </div>
                  )}

                  <div>
                    <input
                      type="text"
                      placeholder="Observaciones del arqueo (opcional)"
                      value={obsCierre}
                      onChange={(e) => setObsCierre(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700"
                >
                  <Lock className="h-4 w-4" />
                  {submitting
                    ? 'Cerrando jornada...'
                    : 'Confirmar Arqueo y Cerrar Caja'}
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleAbrir} className="space-y-5 p-5">
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Usuario Encargado
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {user?.nombre_apellido || '-'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Store className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sucursal
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {sucursales.find(
                    (s) => String(s.id_sucursal) === selectedSucursalId,
                  )?.nombre ||
                    user?.nombre_sucursal ||
                    'Sucursal Asignada'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Saldos Iniciales al Abrir Jornada
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Detalla el efectivo físico en caja y los saldos previos en banca móvil (QR) o cuenta bancaria para transferencias.
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs dark:border-blue-500/30 dark:bg-blue-500/10">
                <span className="text-slate-600 dark:text-slate-300">
                  Efec: {formatCurrency(Number(montoInicial || 0) || 0)} + QR:{' '}
                  {formatCurrency(Number(montoInicialQr || 0) || 0)} + Transf:{' '}
                  {formatCurrency(Number(montoInicialTransf || 0) || 0)}
                </span>
                <span className="font-bold text-blue-700 dark:text-blue-300">
                  = Total:{' '}
                  {formatCurrency(
                    (Number(montoInicial || 0) || 0) +
                      (Number(montoInicialQr || 0) || 0) +
                      (Number(montoInicialTransf || 0) || 0),
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Tarjeta 1: Efectivo */}
              <div className="rounded-xl border border-emerald-200 bg-white p-3.5 shadow-2xs dark:border-emerald-500/25 dark:bg-slate-900">
                <label
                  htmlFor="montoInicial"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <Banknote className="h-4 w-4" />
                  </span>
                  Efectivo en Caja *
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Bs
                  </span>
                  <input
                    id="montoInicial"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={montoInicial}
                    onChange={(e) => setMontoInicial(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/50 py-2 pr-3 pl-9 text-base font-bold text-slate-900 outline-none [appearance:textfield] focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setMontoInicial(String(amt))}
                      className="rounded-md border border-emerald-200 bg-emerald-50/60 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                    >
                      Bs {amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tarjeta 2: Banca Móvil / QR */}
              <div className="rounded-xl border border-indigo-200 bg-white p-3.5 shadow-2xs dark:border-indigo-500/25 dark:bg-slate-900">
                <label
                  htmlFor="montoInicialQr"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <QrCode className="h-4 w-4" />
                  </span>
                  Banca Móvil / QR
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    Bs
                  </span>
                  <input
                    id="montoInicialQr"
                    type="number"
                    step="0.01"
                    min="0"
                    value={montoInicialQr}
                    onChange={(e) => setMontoInicialQr(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/50 py-2 pr-3 pl-9 text-base font-bold text-slate-900 outline-none [appearance:textfield] focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Saldo previo disponible en aplicación / QR al iniciar turno.
                </p>
              </div>

              {/* Tarjeta 3: Transferencia / Banco */}
              <div className="rounded-xl border border-violet-200 bg-white p-3.5 shadow-2xs dark:border-violet-500/25 dark:bg-slate-900">
                <label
                  htmlFor="montoInicialTransf"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
                    <Landmark className="h-4 w-4" />
                  </span>
                  Transferencia / Banco
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-violet-600 dark:text-violet-400">
                    Bs
                  </span>
                  <input
                    id="montoInicialTransf"
                    type="number"
                    step="0.01"
                    min="0"
                    value={montoInicialTransf}
                    onChange={(e) => setMontoInicialTransf(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/50 py-2 pr-3 pl-9 text-base font-bold text-slate-900 outline-none [appearance:textfield] focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Saldo previo en cuenta bancaria para transferencias con comisión.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="flex-1">
              <label
                htmlFor="cajaObservaciones"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Observaciones de Apertura (Opcional)
              </label>
              <textarea
                id="cajaObservaciones"
                rows={2}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Ej: Fondo de cambio en billetes menores, saldo previo en banco..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
            >
              <PlayCircle className="h-4 w-4" />
              {submitting ? 'Registrando...' : 'Iniciar Jornada (Abrir Caja)'}
            </button>
          </div>
        </form>
      )}
      <RegistrarEgresoModal
        isOpen={egresoModalOpen}
        idSucursal={
          isSuperAdmin && selectedSucursalId
            ? Number(selectedSucursalId)
            : undefined
        }
        onClose={() => setEgresoModalOpen(false)}
        onSaved={onEgresoCreated}
      />
      <RegistrarIngresoModal
        isOpen={ingresoModalOpen}
        idSucursal={
          isSuperAdmin && selectedSucursalId
            ? Number(selectedSucursalId)
            : undefined
        }
        onClose={() => setIngresoModalOpen(false)}
        onSaved={onEgresoCreated}
      />
    </div>
  );
}
