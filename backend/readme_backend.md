# Backend API REST - MCMatias

API RESTful para el sistema de gestión **MCMatias**, desarrollada con **Django 6.0.1** y **Django REST Framework (DRF)**. Implementa **Control de Acceso Basado en Roles (RBAC)**, **Aislamiento Multisucursal**, **Soft Delete**, pagos combinados (**Efectivo / QR / Mixto**) y reportes exportables a PDF/Excel.

## 🛠 Tecnologías

- **Lenguaje**: Python 3.10+
- **Framework**: Django 6.0.1
- **API**: Django REST Framework 3.16.1
- **Autenticación**: JWT (`djangorestframework-simplejwt`)
- **Documentación**: Swagger UI (`drf-spectacular`)
- **Base de Datos**: **PostgreSQL** (`psycopg[binary]`, `dj-database-url`) — compatible también con MySQL/MariaDB opcional mediante `pymysql`
- **Zona Horaria**: `America/La_Paz` (Bolivia, UTC-4)
- **Archivos**: **Pillow** (imágenes de productos y servicios técnicos)
- **Reportes**: **openpyxl** (Excel) y **reportlab** (PDF)
- **Filtros**: **SearchFilter** de DRF para búsquedas 100% server-side
- **Variables de Entorno**: `python-dotenv` (carga automática de `backend/.env`)
- **Archivos Estáticos**: **WhiteNoise** (`CompressedStaticFilesStorage`)
- **Producción**: **Dokploy** (Railpack + Gunicorn + Traefik + Volume Mounts) o VPS (`gunicorn` + `nginx`)

## 📂 Estructura del Proyecto

```
backend/
├── api/
│   ├── migrations/          # Migraciones (incl. 0020 stock_ilimitado, 0021/0022 pagos mixtos)
│   ├── models.py            # Modelos de datos
│   ├── views.py             # ViewSets con RBAC, soft delete, paginación y búsqueda
│   ├── views_reports.py     # Endpoints de reportes (dashboard, PDF, Excel)
│   ├── serializers.py       # Serializadores con validaciones de stock y pagos
│   └── urls.py              # Rutas de API con DefaultRouter
├── config/
│   ├── __init__.py          # Carga opcional de pymysql
│   ├── settings.py          # Configuración global (PostgreSQL via DATABASE_URL, WhiteNoise, JWT, CORS/CSRF, TZ)
│   └── urls.py              # URLs principales (incluye servicio de /media/ en producción)
├── docs/
│   └── guia_deploy_dokploy.md # Guía oficial de despliegue en Dokploy
├── instrucciones/           # Guías de setup, VPS/cPanel y endpoints
├── logs/                    # Logs de Gunicorn
├── media/uploads/           # Imágenes subidas
├── gunicorn.conf.py
└── requirements.txt
```

## ⚙️ Configuración de Entorno (`.env`)

El proyecto carga automáticamente `backend/.env` con `python-dotenv`.

### Configuración recomendada (PostgreSQL)
```env
DEBUG=True
SECRET_KEY=una_clave_larga_y_secreta

DATABASE_URL=postgres://postgres:tu_password@localhost:5432/mcmatias
DB_SSL_REQUIRE=False

# Lista separada por comas, sin espacios
ALLOWED_HOSTS=127.0.0.1,localhost,0.0.0.0,172.21.29.251
CORS_ALLOW_ALL_ORIGINS=True
CSRF_TRUSTED_ORIGINS=https://api.tudominio.com
```

> Si no se define `DATABASE_URL`, `settings.py` mantiene el fallback a variables `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`.

## 🚀 Instalación Rápida (Local)

```powershell
# 1. Crear y activar entorno virtual
python -m venv venv
.\venv\Scripts\activate

# 2. Instalar dependencias
pip install -r requirements.txt

# 3. Configurar backend/.env con DATABASE_URL de PostgreSQL

# 4. Aplicar migraciones (crea tablas + 5 Roles + Sucursal Central)
python manage.py migrate

# 5. Crear superusuario (opcional)
python manage.py createsuperuser

# 6. Iniciar servidor accesible en red local
python manage.py runserver 0.0.0.0:8001
```

## 🔐 Sistema RBAC y Roles Fijos

El sistema utiliza 5 roles fijos identificados por `numero_rol`. El endpoint `/api/roles/` es **estrictamente de solo lectura** (`ReadOnlyModelViewSet`):

| `numero_rol` | Nombre del Rol | Alcance |
|---|---|---|
| **1** | Super Administrador | 👑 **Acceso Global** — Gestiona todas las sucursales |
| **2** | Administrador | 🔒 **Sucursal asignada** — Gestión completa de su sucursal |
| **3** | Técnico | 🔒 **Sucursal asignada** — Servicios técnicos y clientes |
| **4** | Cajero | 🔒 **Sucursal asignada** — Ventas, servicios, productos y clientes |
| **5** | Técnico y Cajero | 🔒 **Sucursal asignada** — Operación combinada |

### Módulos Globales vs Aislados por Sucursal
- **Globales**: `Productos`, `Clientes`, `Categorías`.
- **Aislados por sucursal**: `Usuarios`, `Sucursales`, `Inventario`, `Ventas`, `Servicios Técnicos` (Super Admin puede ver y filtrar todas las sucursales; si no envía `id_sucursal` al crear una venta o servicio, se usa automáticamente `request.user.id_sucursal`).

## 📋 Endpoints Principales

Todos los listados utilizan paginación por defecto (`10` items/página, `?page=N`) y búsqueda server-side (`?search=...`).

| Endpoint | Modo / Tipo | Búsqueda (`?search=`) | Notas / Acciones Custom |
|---|---|---|---|
| `/api/token/` y `/api/token/refresh/` | Auth JWT | - | Bloquea login de usuarios con `activo=False` |
| `/api/perfil/` | Usuario Auth | - | `GET`, `PATCH` (perfil y contraseña) |
| `/api/roles/` | Solo lectura | ❌ | `ReadOnlyModelViewSet` (solo `GET`) |
| `/api/sucursales/` | Config | 🔍 `nombre`, `direccion`, `telefono` | Soft delete + `PATCH /reactivar/` |
| `/api/usuarios/` | 🔒 Aislado | 🔍 `nombre_apellido`, `correo_electronico` | Soft delete + `PATCH /reactivar/` |
| `/api/categorias/` | 🌍 Global | 🔍 `nombre_categoria`, `tipo` | `?tipo=producto\|servicio`, soft delete + `PATCH /reactivar/` |
| `/api/clientes/` | 🌍 Global | 🔍 `nombre_apellido`, `cedula_identidad`, `celular`, `correo_electronico` | Soft delete + `PATCH /reactivar/` |
| `/api/productos/` | 🌍 Global | 🔍 `nombre_producto`, `codigo_barras`, `descripcion` | `stock_sucursal`, `stock_ilimitado`, `eliminar_foto`, `?solo_con_stock=true`, `?id_sucursal=`, `PATCH /reactivar/`, `PATCH /ajustar_stock/` |
| `/api/inventario/` | 🔒 Aislado | 🔍 `id_producto__nombre_producto`, `id_producto__codigo_barras` | Stock por sucursal |
| `/api/ventas/` | 🔒 Aislado | 🔍 `numero_boleta`, `id_cliente__nombre_apellido`, `id_cliente__cedula_identidad` | `tipo_pago` (`Efectivo`/`QR`/`Mixto`), `monto_efectivo`, `monto_qr`, `PATCH /anular/` |
| `/api/detalle_ventas/` | Relación | - | `?id_venta=X`, valida/descuenta stock (omite descuento si `stock_ilimitado=True`) |
| `/api/servicios_tecnicos/` | 🔒 Aislado | 🔍 `numero_servicio`, `id_cliente__nombre_apellido`, `marca_dispositivo`, `modelo_dispositivo` | Flujo secuencial (`Recibido`→`En Reparación`→`Para Retirar`→`Entregado`), `PATCH /cambiar_estado/`, `POST /cobrar_saldo/`, `insumos_json`, `pagos`, `PATCH /anular/` |
| `/api/almacenes/` | 🔒 Aislado | 🔍 `nombre`, `ubicacion`, `id_sucursal__nombre` | Almacenes por sucursal, `es_principal`, soft delete + `PATCH /reactivar/` |
| `/api/caja_inicio/` | 🔒 Aislado | 🔍 `id_usuario__nombre_apellido`, `observaciones`, `id_sucursal__nombre` | Apertura de jornada, `GET /estado_actual/` (arqueo en vivo), `PATCH /{id}/cerrar/` |
| `/api/egresos_caja/` | 🔒 Aislado | 🔍 `concepto`, `nota`, `numero_comprobante`, `id_usuario__nombre_apellido` | Salidas de dinero con nota obligatoria vinculadas a caja abierta, `PATCH /{id}/anular/` |
| `/api/ingresos_caja/` | 🔒 Aislado | 🔍 `concepto`, `nota`, `numero_comprobante`, `id_usuario__nombre_apellido` | Ingresos manuales a caja (cambio, reposición y devolución de vueltos), `PATCH /{id}/anular/` |
| `/api/movimientos_inventario/` | 🔒 Aislado | 🔍 `id_producto__nombre_producto`, `codigo_barras`, `motivo`, `referencia` | Kardex: `GET /resumen/`, `POST /registrar_ingreso/`, `POST /ajustar_inventario/`, `POST /transferir/` |
| `/api/reportes/ventas/{dashboard,pdf,excel}/` | Reporte | - | KPIs, gráficos y exportación PDF/Excel estilizada |
| `/api/reportes/servicios/{dashboard,pdf,excel}/` | Reporte | - | KPIs, gráficos y exportación PDF/Excel estilizada |
| `/api/reportes/cobranzas/{dashboard,pdf,excel}/` | Reporte | - | Cobranzas y Egresos (`fecha_desde`/`fecha_hasta`), sucursal y exportación PDF/Excel |
| `/api/reportes/inventario/{pdf,excel}/` | Reporte | - | Exportación PDF/Excel del Kardex de inventario |

## ✨ Actualizaciones Recientes

- **Saldos Iniciales por Medio en Caja Inicio (`0035`)**:
  - Campos `monto_inicial_qr` y `monto_inicial_transferencia` en `CajaInicio`, integrados en el arqueo en vivo (`total_qr = monto_inicial_qr + movimientos_qr - egresos_qr`) y `total_inicial_global`.
- **Sucursales Desactivadas y Ubicación Automática de Almacenes**:
  - `SucursalViewSet` filtra `activo=True` por defecto (visible inactivas solo con `?incluir_inactivas=true` en Gestión de Sucursales); `AlmacenViewSet` filtra `id_sucursal__activo=True` y `CustomTokenObtainPairSerializer` bloquea el login de usuarios con sucursal desactivada.
  - `AlmacenViewSet` y `SucursalViewSet` sincronizan automáticamente `almacen.ubicacion = sucursal.direccion`.
- **Ingresos de Caja (`0034`)**:
  - Modelo `IngresoCaja` y endpoint `/api/ingresos_caja/` (`Devolución de Vuelto`, `Cambio / Sencillo`, `Reposición de Fondos`, `Otros`) vinculados a la caja abierta del día, con suma automática al arqueo (`ingresos_efectivo`, `ingresos_qr`) y visibilidad en **Cobranzas y Egresos**.
- **Flujo Secuencial, Bloqueo de Cobro y Pagos por Fecha Exacta (`0033`)**:
  - Estado inicial `Recibido` en `ServicioTecnico`, validación de transiciones secuenciales (`PATCH /cambiar_estado/` y `perform_update`) y bloqueo de cobro en caja hasta que el servicio esté en `Para Retirar`. El **Super Administrador** (`numero_rol=1`) puede mover estados hacia adelante o atrás libremente.
  - Nuevo modelo `PagoServicio` (`Adelanto` / `Liquidación`) y endpoint `POST /api/servicios_tecnicos/{id}/cobrar_saldo/` para liquidar el saldo en caja abierto (`Efectivo`/`QR`/`Mixto`) y marcar `Entregado`.
  - `CajaInicioViewSet` y `CobranzasBaseView` leen `PagoServicio` por caja y `fecha_pago` exacta para reflejar cada abono en su día correspondiente.
- **Ventas Anuladas en Rojo (Reportes PDF y Excel)**:
  - `ReporteVentasPDFView` y `ReporteVentasExcelView` marcan en rojo las ventas con estado `Anulada` y las excluyen de los totales activos (`TOTALES (ACTIVAS)`).
- **Insumos Múltiples, Utilidad y Anulados en Servicios Técnicos (Migraciones `0030`–`0032`)**:
  - Modelo `InsumoServicio` (`nombre`, `costo`) vinculado a `ServicioTecnico` mediante `insumos_json` en creación/edición, sincronizando automáticamente `costo_repuesto` y `utilidad`.
  - Reportes de Servicios (`ReporteServiciosDashboardView`, `ReporteServiciosPDFView` en `landscape(letter)` y `ReporteServiciosExcelView` con `wrap_text`): incluyen `detalle_servicios` y columna **Insumos / Repuestos**, resaltan en rojo los servicios `Anulado` y los excluyen de los totales activos.
- **Super Administrador Automático (`setup_initial_data`)**:
  - Soporte de `--create-superuser` en `manage.py setup_initial_data` para crear de forma idempotente el usuario Super Administrador por defecto en despliegues de Dokploy.
- **Almacenes por Sucursal y Kardex de Inventario (Migraciones `0026`–`0029`)**:
  - Modelo `Almacen` separado de `Sucursal` (con creación automática de *Almacén Principal* por sucursal).
  - `Inventario` y `MovimientoInventario` vinculados a `id_almacen`, con trazabilidad automática en ajustes, ventas y anulaciones, más acciones `registrar_ingreso`, `ajustar_inventario` y `transferir` (entre almacenes de la misma sucursal).
- **Caja Inicio, Arqueo Físico y Egresos (Migraciones `0023`–`0025`)**:
  - Modelo `CajaInicio` con validación obligatoria de caja abierta al crear Ventas o Servicios Técnicos, cálculo en tiempo real de efectivo esperado y cotejo contra dinero físico contado al cerrar.
  - Modelo `EgresoCaja` con nota obligatoria y descuento automático del efectivo esperado en el arqueo.
- **Reportes de Cobranzas y Excel Corporativo**:
  - Endpoints `/api/reportes/cobranzas/{dashboard,pdf,excel}/` y `/api/reportes/inventario/{pdf,excel}/`.
  - Rediseño profesional con `openpyxl.styles` para todos los Excel (Ventas, Servicios, Cobranzas e Inventario): banner corporativo, metadatos con Sucursal y Período, resúmenes, formato `"Bs "#,##0.00`, filas cebra y totales.
- **Edición de Usuarios corregida**:
  - `UsuarioSerializer.update()` implementado con `set_password()` para hashear contraseñas al editar, `password` opcional en edición y acceso a usuarios inactivos en `PATCH /api/usuarios/{id}/`.
- **Migración a PostgreSQL**: Soporte nativo con `psycopg[binary]` y `dj-database-url` vía `DATABASE_URL` y zona horaria `America/La_Paz`.
- **Productos e Inventario Unificados**:
  - Campo `stock_ilimitado` en `Producto` (migración `0020_producto_stock_ilimitado`).
  - Anotación de `stock_sucursal` y filtro `?solo_con_stock=true` en `/api/productos/`.
  - Creación/actualización automática de registro en `Inventario` al crear/editar producto según sucursal del usuario.
  - Soporte de bandera `eliminar_foto` en `ProductoSerializer` para remover imágenes existentes.
- **Pagos Mixtos (Efectivo + QR)**:
  - Campos `tipo_pago` (`Efectivo`, `QR`, `Mixto`), `monto_efectivo` y `monto_qr` en `ServicioTecnico` (migración `0021`) y `Venta` (migración `0022`) con validación de suma exacta en serializers.
- **Estabilidad Multi-Sucursal**:
  - Fallback automático de `id_sucursal` para Super Admin en `VentaViewSet` y `ServicioTecnicoViewSet` para evitar `IntegrityError` (`NotNullViolation`).
- **Estandarización de Soft Delete y Búsqueda**:
  - `SucursalViewSet` actualizado con `SearchFilter`, borrado lógico (`activo=False`) y `PATCH /reactivar/`.
  - `RolViewSet` restringido a solo lectura (`ReadOnlyModelViewSet`).
  - `UsuarioViewSet` con `SearchFilter` en `nombre_apellido` y `correo_electronico`.

- **Preparación y Guía de Despliegue en Dokploy**:
  - Guía completa en [docs/guia_deploy_dokploy.md](docs/guia_deploy_dokploy.md) (Railpack, `Run Command`, PostgreSQL interno, Volume Mount `/app/media`, Traefik + HTTPS).
  - Integración de **WhiteNoise** (`whitenoise==6.12.0`), `STATIC_ROOT`, servicio de `/media/` en `DEBUG=False`, `DB_SSL_REQUIRE`, `CORS_ALLOW_ALL_ORIGINS` y `CSRF_TRUSTED_ORIGINS`.

## 📚 Documentación Interactiva (Swagger)

Con el servidor corriendo en el puerto `8001`:
👉 `http://127.0.0.1:8001/api/schema/swagger-ui/`

## ☁️ Despliegue en Producción

- **Dokploy (Recomendado — Railpack + PostgreSQL + Volume Mounts)**: ver [docs/guia_deploy_dokploy.md](docs/guia_deploy_dokploy.md)
- **VPS (Linux) con Gunicorn + Nginx + Systemd**: ver `instrucciones/setup_guide_vps.md`
- **cPanel**: ver `instrucciones/deployment_cpanel.md`
