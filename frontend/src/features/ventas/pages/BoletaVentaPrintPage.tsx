import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Printer, X } from 'lucide-react';
import { ventasApi } from '@/features/ventas/api/ventasApi';
import '@/features/ventas/styles/boletaVentasPrint.css';
import type {
  DetalleVenta,
  FormatoBoleta,
  Venta,
} from '@/features/ventas/types/venta.types';
import { Loader } from '@/shared/components/Loader';
import { formatDateTime, formatShortDate } from '@/shared/utils/formatters';

function formatAmount(val: string | number): string {
  return Number(val || 0).toFixed(2);
}

export function BoletaVentaPrintPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const formatoParam = searchParams.get('formato');
  // Temporal hasta nuevo aviso: formato por defecto Panorámica 21 × 9 cm
  const formato: FormatoBoleta =
    formatoParam === 'ticket' || formatoParam === 'a4'
      ? formatoParam
      : 'panoramica';

  const [venta, setVenta] = useState<Venta | null>(null);
  const [detalles, setDetalles] = useState<DetalleVenta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const numericId = Number(id);
    if (!numericId) {
      setError('ID de venta inválido.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [v, det] = await Promise.all([
          ventasApi.getById(numericId),
          ventasApi.getDetalles(numericId),
        ]);
        if (!cancelled) {
          setVenta(v);
          setDetalles(det);
        }
      } catch {
        if (!cancelled) setError('No se pudo cargar la boleta de venta.');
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
    return <Loader fullScreen message="Generando boleta de venta..." />;
  }

  if (error || !venta) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="rounded-xl bg-white p-6 text-center shadow">
          <p className="text-sm font-medium text-rose-600">
            {error || 'Venta no encontrada'}
          </p>
        </div>
      </div>
    );
  }

  const telefonos = [venta.cel1_sucursal, venta.cel2_sucursal]
    .filter(Boolean)
    .join(' / ');
  const esAnulada = venta.estado === 'Anulada';
  const pagoMixtoDetalle =
    venta.tipo_pago === 'Mixto'
      ? ` (Efec: Bs ${formatAmount(venta.monto_efectivo ?? 0)} / QR: Bs ${formatAmount(venta.monto_qr ?? 0)})`
      : '';

  return (
    <div className="boleta-print-root">
      {/* Barra de control (no se imprime) */}
      <div className="no-print mx-auto mb-5 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          {(
            // Temporal hasta nuevo aviso: ocultamos Ticket 80mm y Boleta A4
            [
              // { id: 'ticket', label: 'Ticket 80mm' },
              // { id: 'a4', label: 'Boleta A4' },
              { id: 'panoramica', label: 'Panorámica 21×9cm (Talonario)' },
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
        <div className="boleta-ticket-sheet">
          <div className="text-center">
            <h1 className="text-sm font-bold tracking-wide">
              MULTICENTRO MATIAS
            </h1>
            {venta.nombre_sucursal && (
              <p className="font-semibold">{venta.nombre_sucursal}</p>
            )}
            {venta.direccion_sucursal && <p>{venta.direccion_sucursal}</p>}
            {telefonos && <p>Tel: {telefonos}</p>}
          </div>

          <hr className="my-2 border-dashed border-black" />

          <div className="space-y-0.5">
            <p>
              <strong>Boleta:</strong> {venta.numero_boleta}
            </p>
            <p>
              <strong>Fecha:</strong> {formatDateTime(venta.fecha_venta)}
            </p>
            <p>
              <strong>Cliente:</strong> {venta.nombre_cliente || 'Sin cliente'}
            </p>
          </div>

          <hr className="my-2 border-dashed border-black" />

          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-black">
                <th className="py-1 text-left">Cant</th>
                <th className="py-1 text-left">Prod</th>
                <th className="py-1 text-right">Subt</th>
              </tr>
            </thead>
            <tbody>
              {detalles.map((d) => (
                <tr key={d.id_detalle_venta}>
                  <td className="py-0.5 pr-1 align-top">{d.cantidad}</td>
                  <td className="py-0.5 pr-1">
                    {d.nombre_producto || `#${d.id_producto}`}
                  </td>
                  <td className="py-0.5 text-right align-top">
                    {formatAmount(d.cantidad * Number(d.precio_venta))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <hr className="my-2 border-dashed border-black" />

          <p className="text-right text-sm font-bold">
            TOTAL: Bs {formatAmount(venta.total_venta)}
          </p>
          <p className="text-right text-[11px]">
            Método de pago: {venta.tipo_pago}
            {pagoMixtoDetalle}
          </p>

          <hr className="my-2 border-dashed border-black" />

          <div className="text-center text-[11px]">
            <p>Atendido por: {venta.nombre_usuario || '-'}</p>
            <p className="mt-1 font-bold">¡Gracias por su compra!</p>
          </div>

          {esAnulada && (
            <div className="boleta-anulada-watermark">
              <span>ANULADA</span>
            </div>
          )}
        </div>
      )}

      {/* FORMATO 2: BOLETA A4 */}
      {formato === 'a4' && (
        <div className="boleta-a4-sheet">
          <div className="text-center">
            <h1 className="text-xl font-extrabold tracking-wide">
              MULTICENTRO MATIAS
            </h1>
            {venta.nombre_sucursal && (
              <h2 className="text-sm font-semibold">{venta.nombre_sucursal}</h2>
            )}
            {venta.direccion_sucursal && (
              <p className="text-xs">{venta.direccion_sucursal}</p>
            )}
            {telefonos && <p className="text-xs">Tel: {telefonos}</p>}
          </div>

          <hr className="my-4 border-black" />

          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <div>
              <p>
                <strong>Boleta N°:</strong> {venta.numero_boleta}
              </p>
              <p>
                <strong>Cliente:</strong> {venta.nombre_cliente || 'Sin cliente'}
              </p>
            </div>
            <div className="text-right">
              <p>
                <strong>Fecha:</strong> {formatDateTime(venta.fecha_venta)}
              </p>
              <p>
                <strong>Método de Pago:</strong> {venta.tipo_pago}
                {pagoMixtoDetalle}
              </p>
            </div>
          </div>

          <hr className="my-4 border-black" />

          <h3 className="mb-2 text-xs font-bold tracking-wider uppercase">
            Detalle de Productos
          </h3>
          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-2 py-1.5 text-left">
                  Producto
                </th>
                <th className="border border-black px-2 py-1.5 text-center">
                  Cantidad
                </th>
                <th className="border border-black px-2 py-1.5 text-right">
                  P. Unitario (Bs)
                </th>
                <th className="border border-black px-2 py-1.5 text-right">
                  Total (Bs)
                </th>
              </tr>
            </thead>
            <tbody>
              {detalles.map((d) => (
                <tr key={d.id_detalle_venta}>
                  <td className="border border-black px-2 py-1.5">
                    {d.nombre_producto || `Producto #${d.id_producto}`}
                  </td>
                  <td className="border border-black px-2 py-1.5 text-center">
                    {d.cantidad}
                  </td>
                  <td className="border border-black px-2 py-1.5 text-right">
                    {formatAmount(d.precio_venta)}
                  </td>
                  <td className="border border-black px-2 py-1.5 text-right font-semibold">
                    {formatAmount(d.cantidad * Number(d.precio_venta))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 text-right">
            <p className="text-lg font-extrabold">
              TOTAL: Bs {formatAmount(venta.total_venta)}
            </p>
          </div>

          <hr className="my-4 border-black" />

          <div className="flex justify-between text-xs">
            <p>Atendido por: {venta.nombre_usuario || '-'}</p>
            <p className="font-bold">¡Gracias por su compra!</p>
          </div>

          {esAnulada && (
            <div className="boleta-anulada-watermark">
              <span>VENTA ANULADA</span>
            </div>
          )}
        </div>
      )}

      {/* FORMATO 3: PANORÁMICA 21cm x 9cm */}
      {formato === 'panoramica' && (
        <div className="boleta-panoramica-sheet">
          <div className="grid grid-cols-3 items-start gap-2">
            <div className="text-[10px] font-bold">{venta.numero_boleta}</div>
            <div className="text-center">
              <p className="text-sm font-extrabold tracking-wide">
                BOLETA DE VENTA
              </p>
              <p className="text-xs font-bold">{venta.numero_boleta}</p>
              <p className="text-[10px]">{formatDateTime(venta.fecha_venta)}</p>
            </div>
            <div className="text-right text-[10px]">
              <p className="font-bold">Multicentro Matias</p>
              {venta.nombre_sucursal && <p>Sucursal: {venta.nombre_sucursal}</p>}
              {venta.direccion_sucursal && <p>{venta.direccion_sucursal}</p>}
              {telefonos && <p>{telefonos}</p>}
            </div>
          </div>

          <hr className="my-2 border-black" />

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <strong>CLIENTE:</strong> {venta.nombre_cliente || 'Sin cliente'}
            </div>
            <div className="flex justify-end gap-4">
              <span>
                <strong>TOTAL BS:</strong> {formatAmount(venta.total_venta)}
              </span>
              <span>
                <strong>PAGO:</strong> {venta.tipo_pago}
                {pagoMixtoDetalle}
              </span>
            </div>
          </div>

          <hr className="my-2 border-black" />

          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-black">
                <th className="w-[10%] py-1 text-center">CANT.</th>
                <th className="w-[60%] py-1 text-left">DESCRIPCIÓN</th>
                <th className="w-[15%] py-1 text-right">P. UNIT.</th>
                <th className="w-[15%] py-1 text-right">SUBTOTAL</th>
              </tr>
            </thead>
            <tbody>
              {detalles.map((d) => (
                <tr key={d.id_detalle_venta} className="border-b border-slate-200">
                  <td className="py-1 text-center">{d.cantidad}</td>
                  <td className="py-1">
                    {d.nombre_producto || `Producto #${d.id_producto}`}
                  </td>
                  <td className="py-1 text-right">
                    {formatAmount(d.precio_venta)}
                  </td>
                  <td className="py-1 text-right font-semibold">
                    {formatAmount(d.cantidad * Number(d.precio_venta))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 grid grid-cols-3 items-end border-t border-black pt-2 text-[10px]">
            <div className="text-center">
              <p className="font-bold">ATENDIDO POR</p>
              <p>{venta.nombre_usuario || '-'}</p>
            </div>
            <div className="text-center text-slate-600">
              Multicentro Matias | {formatShortDate(venta.fecha_venta)}
            </div>
            <div className="text-center">
              <p className="font-bold">RECIBÍ CONFORME</p>
              <p>{venta.nombre_cliente || 'Cliente'}</p>
            </div>
          </div>

          {esAnulada && (
            <div className="boleta-anulada-watermark">
              <span>VENTA ANULADA</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
