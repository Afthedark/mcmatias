import Swal from 'sweetalert2';

function getThemeColors() {
  const isDark = document.documentElement.classList.contains('dark');
  return isDark
    ? { background: '#1e293b', color: '#f1f5f9' }
    : { background: '#ffffff', color: '#1e293b' };
}

export function showToast(
  title: string,
  icon: 'success' | 'error' | 'warning' | 'info' = 'success',
): void {
  const theme = getThemeColors();
  void Swal.fire({
    toast: true,
    position: 'top-end',
    icon,
    title,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    background: theme.background,
    color: theme.color,
  });
}

export async function showConfirmDialog(options: {
  title: string;
  text: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  icon?: 'warning' | 'question' | 'info';
}): Promise<boolean> {
  const theme = getThemeColors();
  const result = await Swal.fire({
    title: options.title,
    text: options.text,
    icon: options.icon ?? 'warning',
    showCancelButton: true,
    confirmButtonColor: '#2563eb',
    cancelButtonColor: '#64748b',
    confirmButtonText: options.confirmButtonText ?? 'Sí, confirmar',
    cancelButtonText: options.cancelButtonText ?? 'Cancelar',
    background: theme.background,
    color: theme.color,
  });
  return result.isConfirmed;
}

export function showErrorAlert(title: string, text: string): void {
  const theme = getThemeColors();
  void Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#2563eb',
    background: theme.background,
    color: theme.color,
  });
}
