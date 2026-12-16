import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Printer, X } from 'lucide-react';
import { serviciosApi } from '@/features/servicios_tecnicos/api/serviciosApi';
import '@/features/servicios_tecnicos/styles/boletaServicioPrint.css';
import type {
  FormatoBoletaServicio,
  ServicioTecnico,
} from '@/features/servicios_tecnicos/types/servicio.types';
import { Loader } from '@/shared/components/Loader';
import { formatDateTime, formatShortDate } from '@/shared/utils/formatters';

function formatAmount(val: string | number | null | undefined): string {
  return Number(val || 0).toFixed(2);
}

export function BoletaServicioPrintPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const formatoParam = searchParams.get('formato');
  // Temporal hasta nuevo aviso: formato por defecto Panorámica 21 × 9 cm
  const formato: FormatoBoletaServicio =
    formatoParam === 'ticket' || formatoParam === 'a4'
      ? formatoParam
      : 'panoramica';

  const [servicio, setServicio] = useState<ServicioTecnico | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const numericId = Number(id);
    if (!numericId) {
      setError('ID de servicio inválido.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data = await serviciosApi.getById(numericId);
        if (!cancelled) setServicio(data);
      } catch {
        if (!cancelled) setError('No se pudo cargar la orden de servicio.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return <Loader fullScreen message="Generando orden de servicio..." />;
  }

  if (error || !servicio) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="rounded-xl bg-white p-6 text-center shadow">
          <p className="text-sm font-medium text-rose-600">
            {error || 'Servicio no encontrado'}
          </p>
        </div>
      </div>
    );
  }

  const telefonos = [servicio.cel1_sucursal, servicio.cel2_sucursal]
    .filter(Boolean)
    .join(' / ');
  const esAnulado = servicio.estado === 'Anulado';
  const tecnicoNombre =
    servicio.nombre_tecnico_asignado || servicio.nombre_usuario || '-';
  const tipoPagoLabel = servicio.tipo_pago || 'Efectivo';
  const pagoMixtoDetalle =
    tipoPagoLabel === 'Mixto'
      ? ` (Efec: Bs ${formatAmount(servicio.monto_efectivo)} / QR: Bs ${formatAmount(servicio.monto_qr)})`
      : '';

  return (
    <div className="servicio-print-root">
      {/* Barra de control (no se imprime) */}
      <div className="no-print mx-auto mb-5 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          {(
            // Temporal hasta nuevo aviso: ocultamos Ticket 80mm y Boleta A4
            [
              // { id: 'ticket', label: 'Ticket 80mm' },
              // { id: 'a4', label: 'Boleta A4' },
              { id: 'panoramica', label: 'Panorámica 21.5×9cm (Talonario)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSearchParams({ formato: f.id })}
              className={[
                'rounded-md px-3 py-1.5 text-xs font-semibold transition',
                formato === f.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70',
              ].join(' ')}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Printer className="h-4 w-4" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={() => window.close()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
            Cerrar
          </button>
        </div>
      </div>

      {/* FORMATO 1: TICKET 80mm */}
      {formato === 'ticket' && (
        <div className="servicio-ticket-sheet">
          <div className="text-center">
            <h1 className="text-sm font-bold tracking-wide">
              MULTICENTRO MATIAS
            </h1>
            {servicio.nombre_sucursal && (
              <p className="font-semibold">{servicio.nombre_sucursal}</p>
            )}
            {servicio.direccion_sucursal && <p>{servicio.direccion_sucursal}</p>}
            {telefonos && <p>Tel: {telefonos}</p>}
          </div>

          <hr className="my-2 border-dashed border-black" />

          <div className="space-y-0.5">
            <p>
              <strong>Servicio:</strong> {servicio.numero_servicio}
            </p>
            <p>
              <strong>Fecha:</strong> {formatDateTime(servicio.fecha_inicio)}
            </p>
            <p>
              <strong>Cliente:</strong> {servicio.nombre_cliente || '-'}
            </p>
            {servicio.celular_cliente && (
              <p>
                <strong>Tel:</strong> {servicio.celular_cliente}
              </p>
            )}
          </div>

          <hr className="my-2 border-dashed border-black" />

          <div className="space-y-0.5">
            <p className="font-bold">DISPOSITIVO</p>
            <p>Marca: {servicio.marca_dispositivo || '-'}</p>
            <p>Modelo: {servicio.modelo_dispositivo || '-'}</p>
            <p>Servicio: {servicio.nombre_categoria || '-'}</p>
          </div>

          <hr className="my-2 border-dashed border-black" />

          <div>
            <p className="font-bold">PROBLEMA:</p>
            <p className="whitespace-pre-wrap">
              {servicio.descripcion_problema || '-'}
            </p>
          </div>

          <hr className="my-2 border-dashed border-black" />

          <div className="space-y-0.5">
            <p>
              <strong>Estado:</strong> {servicio.estado}
            </p>
            <p>Costo: Bs {formatAmount(servicio.costo_estimado)}</p>
            <p>Adelanto: Bs {formatAmount(servicio.adelanto)}</p>
            <p className="font-bold">
              Saldo: Bs {formatAmount(servicio.saldo)}
            </p>
            <p>
              Pago: {tipoPagoLabel}
              {pagoMixtoDetalle}
            </p>
          </div>

          <hr className="my-2 border-dashed border-black" />

          <div className="text-center text-[11px]">
            <p>Técnico: {tecnicoNombre}</p>
            <p className="mt-1 font-bold">¡Gracias por confiar en nosotros!</p>
          </div>

          {esAnulado && (
            <div className="servicio-anulado-watermark">
              <span>SERVICIO ANULADO</span>
            </div>
          )}
        </div>
      )}

      {/* FORMATO 2: BOLETA A4 */}
      {formato === 'a4' && (
        <div className="servicio-a4-sheet">
          <div className="text-center">
            <h1 className="text-xl font-extrabold tracking-wide">
              MULTICENTRO MATIAS
            </h1>
            {servicio.nombre_sucursal && (
              <h2 className="text-sm font-semibold">
                {servicio.nombre_sucursal}
              </h2>
            )}
            {servicio.direccion_sucursal && (
              <p className="text-xs">{servicio.direccion_sucursal}</p>
            )}
            {telefonos && <p className="text-xs">Tel: {telefonos}</p>}
          </div>

          <hr className="my-4 border-black" />

          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <div>
              <p>
                <strong>Orden de Servicio N°:</strong>{' '}
                {servicio.numero_servicio}
              </p>
              <p>
                <strong>Cliente:</strong> {servicio.nombre_cliente || '-'}
              </p>
              {servicio.celular_cliente && (
                <p>
                  <strong>Celular:</strong> {servicio.celular_cliente}
                </p>
              )}
            </div>
            <div className="text-right">
              <p>
                <strong>Fecha de Ingreso:</strong>{' '}
                {formatDateTime(servicio.fecha_inicio)}
              </p>
              <p>
                <strong>Estado:</strong> {servicio.estado}
              </p>
            </div>
          </div>

          <hr className="my-4 border-black" />

          <h3 className="mb-2 text-xs font-bold tracking-wider uppercase">
            Información del Dispositivo
          </h3>
          <table className="w-full border-collapse border border-black text-xs">
            <tbody>
              <tr>
                <td className="w-40 border border-black bg-slate-100 px-3 py-1.5 font-bold">
                  Marca
                </td>
                <td className="border border-black px-3 py-1.5">
                  {servicio.marca_dispositivo || '-'}
                </td>
              </tr>
              <tr>
                <td className="border border-black bg-slate-100 px-3 py-1.5 font-bold">
                  Modelo
                </td>
                <td className="border border-black px-3 py-1.5">
                  {servicio.modelo_dispositivo || '-'}
                </td>
              </tr>
              <tr>
                <td className="border border-black bg-slate-100 px-3 py-1.5 font-bold">
                  Tipo de Servicio
                </td>
                <td className="border border-black px-3 py-1.5">
                  {servicio.nombre_categoria || '-'}
                </td>
              </tr>
            </tbody>
          </table>

          <h3 className="mt-4 mb-1.5 text-xs font-bold tracking-wider uppercase">
            Descripción del Problema
          </h3>
          <div className="min-h-[60px] rounded border border-black p-3 text-xs whitespace-pre-wrap">
            {servicio.descripcion_problema || '-'}
          </div>

          <div className="mt-4 flex justify-end">
            <div className="w-56 space-y-1 text-right text-sm">
              <p>
                <strong>Costo:</strong> Bs {formatAmount(servicio.costo_estimado)}
              </p>
              <p>
                <strong>Adelanto:</strong> Bs {formatAmount(servicio.adelanto)}
              </p>
              <p className="border-t border-black pt-1 text-base font-extrabold">
                Saldo: Bs {formatAmount(servicio.saldo)}
              </p>
              <p className="text-xs">
                <strong>Método de Pago:</strong> {tipoPagoLabel}
                {pagoMixtoDetalle}
              </p>
            </div>
          </div>

          <hr className="my-4 border-black" />

          <div className="flex justify-between text-xs">
            <p>Técnico asignado: {tecnicoNombre}</p>
            <p className="font-bold">¡Gracias por confiar en nuestro servicio!</p>
          </div>

          {esAnulado && (
            <div className="servicio-anulado-watermark">
              <span>SERVICIO ANULADO</span>
            </div>
          )}
        </div>
      )}

      {/* FORMATO 3: PANORÁMICA 21.5cm x 9cm (Talón 30% + Cuerpo 70%) */}
      {formato === 'panoramica' && (
        <div className="servicio-panoramica-sheet grid grid-cols-12">
          {/* Talón Izquierdo (30% -> 4 cols) */}
          <div className="col-span-4 border-r border-dashed border-black p-3 text-[10px]">
            <div className="text-center">
              <p className="font-extrabold">SERVICIO TÉCNICO</p>
              <p className="font-bold">{servicio.numero_servicio}</p>
              <p>{servicio.nombre_sucursal || ''}</p>
              <p className="text-[9px]">
                Ingresado: {formatShortDate(servicio.fecha_inicio)}
              </p>
            </div>

            <hr className="my-1.5 border-black" />

            <div className="space-y-0.5">
              <p>
                <strong>CLIENTE:</strong> {servicio.nombre_cliente || '-'}
              </p>
              <p>
                <strong>CELULAR:</strong> {servicio.celular_cliente || '-'}
              </p>
              <p>
                <strong>MARCA:</strong> {servicio.marca_dispositivo || '-'}
              </p>
              <p>
                <strong>MODELO:</strong> {servicio.modelo_dispositivo || '-'}
              </p>
              <p className="line-clamp-2">
                <strong>FALLA:</strong> {servicio.descripcion_problema || '-'}
              </p>
              <p>
                <strong>TÉCNICO:</strong> {tecnicoNombre}
              </p>
            </div>

            <hr className="my-1.5 border-black" />

            <div className="space-y-0.5 text-right">
              <p>
                <strong>TOTAL:</strong> Bs {formatAmount(servicio.costo_estimado)}
              </p>
              <p>
                <strong>A CUENTA:</strong> Bs {formatAmount(servicio.adelanto)}
              </p>
              <p className="font-extrabold">
                SALDO: Bs {formatAmount(servicio.saldo)}
              </p>
            </div>
          </div>

          {/* Cuerpo Derecho (70% -> 8 cols) */}
          <div className="col-span-8 flex flex-col justify-between p-3 text-[10.5px]">
            <div>
              <div className="grid grid-cols-3 items-start gap-2">
                <div className="text-[9px] font-bold">
                  {servicio.numero_servicio}
                </div>
                <div className="text-center">
                  <p className="text-xs font-extrabold">
                    ORDEN DE SERVICIO TÉCNICO
                  </p>
                  <p className="font-bold">{servicio.numero_servicio}</p>
                  <p className="text-[9px]">
                    {formatDateTime(servicio.fecha_inicio)}
                  </p>
                </div>
                <div className="text-right text-[9px]">
                  <p className="font-bold">Multicentro Matias</p>
                  {servicio.nombre_sucursal && (
                    <p>{servicio.nombre_sucursal}</p>
                  )}
                  {servicio.direccion_sucursal && (
                    <p>{servicio.direccion_sucursal}</p>
                  )}
                  {telefonos && <p>{telefonos}</p>}
                </div>
              </div>

              <hr className="my-1.5 border-black" />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p>
                    <strong>CLIENTE:</strong> {servicio.nombre_cliente || '-'}
                  </p>
                  <p>
                    <strong>EQUIPO:</strong>{' '}
                    {[servicio.marca_dispositivo, servicio.modelo_dispositivo]
                      .filter(Boolean)
                      .join(' ') || '-'}
                  </p>
                  <p>
                    <strong>SERVICIO:</strong>{' '}
                    {servicio.nombre_categoria || '-'}
                  </p>
                </div>
                <div className="text-right">
                  <p>
                    <strong>TOTAL:</strong> Bs{' '}
                    {formatAmount(servicio.costo_estimado)}
                  </p>
                  <p>
                    <strong>A CUENTA:</strong> Bs{' '}
                    {formatAmount(servicio.adelanto)}
                  </p>
                  <p className="font-extrabold">
                    SALDO: Bs {formatAmount(servicio.saldo)}
                  </p>
                  <p className="text-[9.5px]">
                    <strong>PAGO:</strong> {tipoPagoLabel}
                    {pagoMixtoDetalle}
                  </p>
                </div>
              </div>

              <hr className="my-1.5 border-black" />

              <p>
                <strong>PROBLEMA REPORTADO:</strong>{' '}
                {servicio.descripcion_problema || '-'}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-3 items-end border-t border-black pt-2 text-[9px]">
              <div className="text-center">
                <p className="font-bold">ATENDIDO POR</p>
                <p>{servicio.nombre_usuario || '-'}</p>
              </div>
              <div className="text-center text-slate-600">
                Estado: {servicio.estado} |{' '}
                {formatShortDate(servicio.fecha_inicio)}
              </div>
              <div className="text-center">
                <p className="font-bold">FIRMA CLIENTE</p>
                <p>{servicio.nombre_cliente || 'Cliente'}</p>
              </div>
            </div>
          </div>

          {esAnulado && (
            <div className="servicio-anulado-watermark">
              <span>SERVICIO ANULADO</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
