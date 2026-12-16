import { Printer, ScrollText, X } from 'lucide-react';
import type {
  FormatoBoletaServicio,
  ServicioTecnico,
} from '@/features/servicios_tecnicos/types/servicio.types';

interface FormatoBoletaServicioModalProps {
  servicio: ServicioTecnico | null;
  onClose: () => void;
  onSelectFormato: (idServicio: number, formato: FormatoBoletaServicio) => void;
}

export function FormatoBoletaServicioModal({
  servicio,
  onClose,
  onSelectFormato,
}: FormatoBoletaServicioModalProps) {
  if (!servicio) return null;

  // Temporal hasta nuevo aviso: solo se habilita el formato Panorámica 21.5 × 9 cm (talonario horizontal)
  const formatos: Array<{
    id: FormatoBoletaServicio;
    title: string;
    subtitle: string;
    icon: typeof ScrollText;
  }> = [
    // {
    //   id: 'ticket',
    //   title: 'Ticket 80mm',
    //   subtitle: 'Impresora térmica de recibos',
    //   icon: Receipt,
    // },
    // {
    //   id: 'a4',
    //   title: 'Boleta A4',
    //   subtitle: 'Hoja carta / A4 completa',
    //   icon: FileText,
    // },
    {
      id: 'panoramica',
      title: 'Panorámica 21.5 × 9 cm',
      subtitle: 'Formato talonario horizontal',
      icon: ScrollText,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="formato-servicio-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="formato-servicio-title"
            className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100"
          >
            <Printer className="h-5 w-5 text-blue-600" />
            Imprimir Orden {servicio.numero_servicio}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 p-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Seleccione el formato de impresión:
          </p>
          {formatos.map((fmt) => {
            const Icon = fmt.icon;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => {
                  onSelectFormato(servicio.id_servicio, fmt.id);
                  onClose();
                }}
                className="flex w-full items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-blue-500 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-500 dark:hover:bg-blue-500/10"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {fmt.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {fmt.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
