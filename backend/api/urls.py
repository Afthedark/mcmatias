from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    RolViewSet, SucursalViewSet, AlmacenViewSet, CategoriaViewSet, 
    UsuarioViewSet, ClienteViewSet, ProductoViewSet, InventarioViewSet, 
    VentaViewSet, DetalleVentaViewSet, ServicioTecnicoViewSet, UserProfileView, CajaInicioViewSet, EgresoCajaViewSet, IngresoCajaViewSet, MovimientoInventarioViewSet
)
from .views_reports import (
    ReporteVentasDashboardView, ReporteVentasPDFView, ReporteVentasExcelView,
    ReporteServiciosDashboardView, ReporteServiciosPDFView, ReporteServiciosExcelView,
    ReporteCobranzasDashboardView, ReporteCobranzasPDFView, ReporteCobranzasExcelView,
    ReporteInventarioExcelView, ReporteInventarioPDFView
)
from .serializers import CustomTokenObtainPairSerializer

router = DefaultRouter()
router.register(r'roles', RolViewSet)
router.register(r'sucursales', SucursalViewSet)
router.register(r'almacenes', AlmacenViewSet)
router.register(r'categorias', CategoriaViewSet)
router.register(r'usuarios', UsuarioViewSet)
router.register(r'clientes', ClienteViewSet)
router.register(r'productos', ProductoViewSet)
router.register(r'inventario', InventarioViewSet)
router.register(r'ventas', VentaViewSet)
router.register(r'detalle_ventas', DetalleVentaViewSet)
router.register(r'servicios_tecnicos', ServicioTecnicoViewSet)
router.register(r'caja_inicio', CajaInicioViewSet)
router.register(r'egresos_caja', EgresoCajaViewSet)
router.register(r'ingresos_caja', IngresoCajaViewSet)
router.register(r'movimientos_inventario', MovimientoInventarioViewSet)


# Custom Token View that blocks inactive users
class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


urlpatterns = [
    path('', include(router.urls)),
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('perfil/', UserProfileView.as_view(), name='user_profile'),
    
    # Reportes Ventas
    path('reportes/ventas/dashboard/', ReporteVentasDashboardView.as_view(), name='reportes_ventas_dashboard'),
    path('reportes/ventas/pdf/', ReporteVentasPDFView.as_view(), name='reportes_ventas_pdf'),
    path('reportes/ventas/excel/', ReporteVentasExcelView.as_view(), name='reportes_ventas_excel'),
    
    # Reportes Servicios
    path('reportes/servicios/dashboard/', ReporteServiciosDashboardView.as_view(), name='reportes_servicios_dashboard'),
    path('reportes/servicios/pdf/', ReporteServiciosPDFView.as_view(), name='reportes_servicios_pdf'),
    path('reportes/servicios/excel/', ReporteServiciosExcelView.as_view(), name='reportes_servicios_excel'),

    # Reportes Cobranzas y Egresos
    path('reportes/cobranzas/dashboard/', ReporteCobranzasDashboardView.as_view(), name='reportes_cobranzas_dashboard'),
    path('reportes/cobranzas/pdf/', ReporteCobranzasPDFView.as_view(), name='reportes_cobranzas_pdf'),
    path('reportes/cobranzas/excel/', ReporteCobranzasExcelView.as_view(), name='reportes_cobranzas_excel'),

    # Reportes Kardex / Inventario
    path('reportes/inventario/pdf/', ReporteInventarioPDFView.as_view(), name='reportes_inventario_pdf'),
    path('reportes/inventario/excel/', ReporteInventarioExcelView.as_view(), name='reportes_inventario_excel'),
]
