import { Cpu } from 'lucide-react';

interface LoaderProps {
  message?: string;
  fullScreen?: boolean;
}

export function Loader({
  message = 'Cargando...',
  fullScreen = false,
}: LoaderProps) {
  return (
    <div
      className={
        fullScreen
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-100/80 backdrop-blur-xs dark:bg-slate-950/80'
          : 'flex min-h-[260px] flex-col items-center justify-center gap-3'
      }
    >
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
        <Cpu className="h-7 w-7 animate-pulse" />
        <span className="absolute inset-0 animate-ping rounded-2xl border border-blue-500/30" />
      </div>
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
        {message}
      </p>
    </div>
  );
}
