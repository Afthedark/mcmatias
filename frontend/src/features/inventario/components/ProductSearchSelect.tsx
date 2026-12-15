import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Check, ChevronDown, Search } from 'lucide-react';
import { inventarioApi } from '@/features/inventario/api/inventarioApi';
import type { ProductoOption } from '@/features/inventario/types/inventario.types';

interface ProductSearchSelectProps {
  value: number | null;
  selectedLabel: string;
  onChange: (id: number, label: string) => void;
  hasError?: boolean;
}

export function ProductSearchSelect({
  value,
  selectedLabel,
  onChange,
  hasError = false,
}: ProductSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<ProductoOption[]>([]);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      try {
        const list = await inventarioApi.searchProductos(
          search,
          controller.signal,
        );
        setOptions(list);
      } catch (err) {
        if (!axios.isCancel(err)) {
          setOptions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [open, search]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={[
          'flex w-full items-center justify-between rounded-lg border bg-white px-3.5 py-2 text-left text-sm transition outline-none dark:bg-slate-800',
          hasError
            ? 'border-red-500 text-red-700 focus:ring-2 focus:ring-red-500/20 dark:text-red-300'
            : 'border-slate-300 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:text-slate-100',
        ].join(' ')}
      >
        <span
          className={
            selectedLabel
              ? 'truncate'
              : 'truncate text-slate-400 dark:text-slate-500'
          }
        >
          {selectedLabel || 'Seleccione producto...'}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-200 p-2 dark:border-slate-800">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto por nombre o código..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <ul className="sidebar-scroll max-h-52 overflow-y-auto py-1">
            {loading ? (
              <li className="px-3 py-2 text-center text-xs text-slate-400">
                Buscando...
              </li>
            ) : options.length === 0 ? (
              <li className="px-3 py-2 text-center text-xs text-slate-400">
                No se encontraron productos
              </li>
            ) : (
              options.map((prod) => {
                const isSelected = prod.id_producto === value;
                return (
                  <li key={prod.id_producto}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(prod.id_producto, prod.nombre_producto);
                        setOpen(false);
                        setSearch('');
                      }}
                      className={[
                        'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition',
                        isSelected
                          ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                      ].join(' ')}
                    >
                      <div className="min-w-0">
                        <p className="truncate">{prod.nombre_producto}</p>
                        {prod.codigo_barras && (
                          <p className="truncate font-mono text-[11px] text-slate-400">
                            {prod.codigo_barras}
                          </p>
                        )}
                      </div>
                      {isSelected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
