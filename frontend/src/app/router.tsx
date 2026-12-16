import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage';
import { AlmacenesPage } from '@/features/almacenes/pages/AlmacenesPage';
import { CajaInicioPage } from '@/features/caja/pages/CajaInicioPage';
import { CategoriasProductosPage } from '@/features/categorias/pages/CategoriasProductosPage';
import { CategoriasServiciosPage } from '@/features/categorias/pages/CategoriasServiciosPage';
import { ClientesPage } from '@/features/clientes/pages/ClientesPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ProductosPage } from '@/features/productos/pages/ProductosPage';
import { ReportesCobranzasPage } from '@/features/reportes_cobranzas/pages/ReportesCobranzasPage';
import { ReportesInventarioPage } from '@/features/reportes_inventario/pages/ReportesInventarioPage';
import { ReportesServiciosPage } from '@/features/reportes_servicios/pages/ReportesServiciosPage';
import { ReportesVentasPage } from '@/features/reportes_ventas/pages/ReportesVentasPage';
import { BoletaServicioPrintPage } from '@/features/servicios_tecnicos/pages/BoletaServicioPrintPage';
import { ServiciosTecnicosPage } from '@/features/servicios_tecnicos/pages/ServiciosTecnicosPage';
import { SucursalesPage } from '@/features/sucursales/pages/SucursalesPage';
import { UsuariosRolesPage } from '@/features/usuarios/pages/UsuariosRolesPage';
import { BoletaVentaPrintPage } from '@/features/ventas/pages/BoletaVentaPrintPage';
import { VentasPage } from '@/features/ventas/pages/VentasPage';
import { AdminLayout } from '@/layouts/AdminLayout/AdminLayout';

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
            <Route path="/caja-inicio" element={<CajaInicioPage />} />

            {/* Módulos planificados para siguientes iteraciones */}
            <Route path="/productos" element={<ProductosPage />} />
            <Route path="/almacenes" element={<AlmacenesPage />} />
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
              element={<ReportesServiciosPage />}
            />
            <Route
              path="/reportes-ventas"
              element={<ReportesVentasPage />}
            />
            <Route
              path="/reportes-cobranzas"
              element={<ReportesCobranzasPage />}
            />
            <Route
              path="/reportes-inventario"
              element={<ReportesInventarioPage />}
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
