import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Loader } from '@/shared/components/Loader';
import { canAccessRoute } from '@/shared/rbac/permissions';

interface ProtectedRouteProps {
  requiredPath?: string;
}

export function ProtectedRoute({ requiredPath }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Loader fullScreen message="Verificando sesión..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const targetPath = requiredPath ?? location.pathname;
  if (!canAccessRoute(user.numero_rol, targetPath)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
