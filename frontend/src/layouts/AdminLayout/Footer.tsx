export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 lg:px-6">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <p>
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            Multicentro Matias
          </strong>{' '}
          &copy; {year}. Todos los derechos reservados.
        </p>
        <p className="text-slate-400 dark:text-slate-500">
          Sistema de Gestión Integral · v2.0
        </p>
      </div>
    </footer>
  );
}
