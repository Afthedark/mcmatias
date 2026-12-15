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
| `/api/servicios_tecnicos/` | 🔒 Aislado | 🔍 `numero_servicio`, `id_cliente__nombre_apellido`, `marca_dispositivo`, `modelo_dispositivo` | `tipo_pago` (`Efectivo`/`QR`/`Mixto`), `monto_efectivo`, `monto_qr`, 3 fotos, `PATCH /anular/` |
| `/api/reportes/ventas/{dashboard,pdf,excel}/` | Reporte | - | KPIs, gráficos y exportación |
| `/api/reportes/servicios/{dashboard,pdf,excel}/` | Reporte | - | KPIs, gráficos y exportación |

## ✨ Actualizaciones Recientes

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
