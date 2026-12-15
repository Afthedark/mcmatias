import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { CategoriasProductosPage } from '@/features/categorias/pages/CategoriasProductosPage';
import { CategoriasServiciosPage } from '@/features/categorias/pages/CategoriasServiciosPage';
import { ClientesPage } from '@/features/clientes/pages/ClientesPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ProductosPage } from '@/features/productos/pages/ProductosPage';
import { BoletaServicioPrintPage } from '@/features/servicios_tecnicos/pages/BoletaServicioPrintPage';
import { ServiciosTecnicosPage } from '@/features/servicios_tecnicos/pages/ServiciosTecnicosPage';
import { SucursalesPage } from '@/features/sucursales/pages/SucursalesPage';
import { UsuariosRolesPage } from '@/features/usuarios/pages/UsuariosRolesPage';
import { BoletaVentaPrintPage } from '@/features/ventas/pages/BoletaVentaPrintPage';
import { VentasPage } from '@/features/ventas/pages/VentasPage';
import { AdminLayout } from '@/layouts/AdminLayout/AdminLayout';
import { ComingSoonPage } from '@/shared/components/ComingSoonPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas públicas */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Rutas protegidas de impresión sin sidebar */}
        <Route element={<ProtectedRoute requiredPath="/ventas" />}>
          <Route path="/boleta-ventas/:id" element={<BoletaVentaPrintPage />} />
        </Route>
        <Route element={<ProtectedRoute requiredPath="/servicios-tecnicos" />}>
          <Route
            path="/boleta-servicio/:id"
            element={<BoletaServicioPrintPage />}
          />
        </Route>

        {/* Rutas protegidas con AdminLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Módulos planificados para siguientes iteraciones */}
            <Route path="/productos" element={<ProductosPage />} />
            <Route
              path="/categorias-productos"
              element={<CategoriasProductosPage />}
            />
            <Route
              path="/inventario"
              element={<Navigate to="/productos" replace />}
            />
            <Route path="/ventas" element={<VentasPage />} />
            <Route
              path="/servicios-tecnicos"
              element={<ServiciosTecnicosPage />}
            />
            <Route
              path="/categorias-servicios"
              element={<CategoriasServiciosPage />}
            />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route
              path="/reportes-servicios"
              element={<ComingSoonPage title="Reportes de Servicios Técnicos" />}
            />
            <Route
              path="/reportes-ventas"
              element={<ComingSoonPage title="Reportes de Ventas" />}
            />
            <Route path="/sucursales" element={<SucursalesPage />} />
            <Route path="/usuarios" element={<UsuariosRolesPage />} />
            <Route
              path="/roles"
              element={<Navigate to="/usuarios" replace />}
            />
          </Route>
        </Route>

        {/* Redirección por defecto */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
