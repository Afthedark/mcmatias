# 🏪 MCMatias - Sistema de Gestión Integral

Sistema completo de gestión empresarial multi-sucursal para control de productos e inventario, punto de venta (POS), servicios técnicos, clientes, sucursales y usuarios. Desarrollado con **Django REST Framework + PostgreSQL** (backend) y **React + Vite + TypeScript + Tailwind CSS v4** con arquitectura **Feature-Based** (frontend).

---

## 📋 Descripción

**MCMatias** es una solución integral diseñada para empresas con múltiples sucursales que requieren gestionar catálogo e inventario, registrar ventas con pagos combinados y administrar órdenes de servicio técnico con emisión de boletas. La arquitectura desacopla completamente la API REST del cliente SPA moderno (el frontend legado en HTML/Bootstrap/JS Vanilla se conserva como referencia en `frontend_old/`).

---

## ✨ Características Principales

### 🔐 Autenticación, Perfil y Seguridad (RBAC)
- **JWT (JSON Web Tokens)** con refresh automático en cola ante respuestas `401`.
- **5 roles fijos del sistema** (`numero_rol` 1 a 5) con aislamiento multi-sucursal en backend y control de rutas/acciones en frontend:
  1. **Super Administrador** (acceso global a todas las sucursales)
  2. **Administrador** (gestión completa de su sucursal)
  3. **Técnico** (servicios técnicos y clientes)
  4. **Cajero** (ventas, servicios técnicos, productos y clientes)
  5. **Técnico y Cajero** (operación combinada)
- **Modal de Perfil y Ajustes** accesible desde el Header con ícono de engranaje (actualización de datos personales, contraseña y configuración de sucursal).
- **Tema Claro por defecto** (con soporte Claro / Oscuro persistente) en toda la interfaz estilo AdminLTE.

### 📊 Dashboard
- Tarjetas KPI en tiempo real (ventas, servicios técnicos, ingresos y actividad).
- **4 gráficos interactivos con Chart.js** con selector de vista **Día / Mes**.
- Tablas de últimas ventas y últimos servicios técnicos.

### 📦 Productos e Inventario (Unificado)
- Módulo unificado de **Productos e Inventario** con asignación automática a la sucursal del usuario.
- Búsqueda 100% **server-side** (nombre, código de barras, descripción) con debounce y paginación.
- Control de stock por sucursal y opción de **Stock ilimitado** (`stock_ilimitado`).
- Carga de fotografía desde archivo o **cámara integrada**, más opción para **quitar foto** de productos existentes.
- Soft delete (desactivar) y reactivación con validación de stock.

### 🛒 Punto de Venta (Ventas / POS)
- Interfaz POS en 2 paneles con pasos numerados (1. Cliente, 2. Productos, 3. Pago).
- Stock en tiempo real por sucursal (con badge `∞ Ilimitado` y filtro `Solo con stock`).
- Métodos de pago: **Efectivo**, **QR** y **Pago Mixto** (Efectivo + QR con cálculo automático de saldo restante) + calculadora de cambio.
- Numeración anual automática (`VTA-YYYY-XXXXX`), descuento automático de inventario y anulación con restauración de stock.
- **Boletas imprimibles** en formatos **80mm**, **A4** y **21×9 cm** (`/boleta-ventas/:id`).

### 🔧 Servicios Técnicos
- Registro de órdenes en formulario de **4 pasos** con hasta **3 fotografías** (archivo o cámara).
- **Flujo secuencial de estados**: `Recibido` → `En Reparación` → `Para Retirar` (terminado) → `Entregado` (y `Anulado`), con consulta de progreso en caja. El **Super Administrador** puede cambiar estados libremente hacia adelante o atrás, mientras los demás roles siguen el flujo secuencial hacia adelante.
- **Bloqueo de cobro y liquidación en caja**: el cobro del saldo pendiente se desbloquea únicamente cuando el técnico marca el servicio como `Para Retirar`, calculando automáticamente la diferencia (`costo_estimado - adelanto`) con pago en **Efectivo**, **QR** o **Mixto**.
- **Trazabilidad de pagos por fecha exacta (`PagoServicio`)**: el adelanto se registra en la caja y reporte de cobranzas del día de recepción, y el saldo liquidado en el del día de cobro.
- **Múltiples insumos / repuestos y utilidad**: registro de 1 o varios insumos con nombre y costo interno por orden, cálculo automático del total de insumos y **utilidad estimada** (no impresos en la boleta del cliente).
- Filtro `Todos` / `Mis Servicios` según rol, búsqueda server-side y numeración automática (`ST-YYYY-XXXXX`).
- **Boletas imprimibles** en formato **Panorámica 21.5×9 cm** por defecto (`/boleta-servicio/:id`).
- **Reportes de Servicios y Ventas** (Web, PDF y Excel): KPIs, gráficos, tabla detallada de insumos/utilidad y resaltado en rojo de órdenes/ventas anuladas excluidas de los totales activos.

### 🏷️ Categorías, 👥 Clientes, 🏢 Sucursales y 👤 Usuarios y Roles
- **Categorías de Productos** (`/categorias-productos`) y **Categorías de Servicios** (`/categorias-servicios`) independientes con búsqueda server-side y soft delete.
- **Clientes** (`/clientes`): búsqueda server-side en 4 campos (nombre, CI, celular, correo), soft delete y reactivación.
- **Sucursales** (`/sucursales`): CRUD completo con búsqueda server-side, soft delete (oculta la sucursal desactivada en todo el sistema y bloquea acceso) y reactivación.
- **Usuarios y Roles** (`/usuarios`): gestión unificada de usuarios con búsqueda server-side, soft delete/reactivación y catálogo de **Roles del Sistema en modo solo lectura**.

---

## 🛠 Tecnologías Utilizadas

### Backend
![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python)
![Django](https://img.shields.io/badge/Django-6.0.1-green?logo=django)
![DRF](https://img.shields.io/badge/DRF-3.16+-red)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+-336791?logo=postgresql&logoColor=white)

- **Python 3.10+** / **Django 6.0.1** / **Django REST Framework 3.16.1**
- **PostgreSQL** (`psycopg[binary]`, `dj-database-url`) con zona horaria `America/La_Paz` (Bolivia)
- **SimpleJWT** (autenticación JWT)
- **WhiteNoise** + **Gunicorn** (archivos estáticos y servidor WSGI listos para **Dokploy**)
- **Pillow** (imágenes), **openpyxl** (Excel), **reportlab** (PDF)
- **drf-spectacular** (documentación OpenAPI / Swagger UI)

### Frontend
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)

- **React 19** + **Vite 8** + **TypeScript** (estricto)
- **Tailwind CSS v4** (`@tailwindcss/vite`, soporte dark mode)
- **React Router** + **Axios** (interceptores JWT)
- **Lucide React** (iconografía), **SweetAlert2** (alertas y confirmaciones), **Chart.js** (gráficos)

---

## 📂 Estructura del Proyecto

```
mcmatias/
├── backend/                        # API REST con Django + PostgreSQL
│   ├── api/                        # Modelos, ViewSets, Serializers, Migraciones, Reportes
│   ├── config/                     # Configuración Django (settings, urls, wsgi/asgi)
│   ├── docs/                       # Guías de despliegue (Dokploy)
│   ├── instrucciones/              # Guías de setup, VPS/cPanel y endpoints
│   ├── media/uploads/              # Imágenes de productos y servicios técnicos
│   ├── readme_backend.md           # Documentación detallada del backend
│   └── requirements.txt            # Dependencias Python
│
├── frontend/                       # SPA moderno (React + Vite + TS + Tailwind v4)
│   ├── src/
│   │   ├── app/                    # Router principal (router.tsx)
│   │   ├── layouts/AdminLayout/    # Sidebar AdminLTE, Header, Footer
│   │   ├── shared/                 # Axios client, RBAC, alertas, formateadores, tema, UI común
│   │   └── features/               # Arquitectura Feature-Based
│   │       ├── auth/               # Login v2.0 con partículas, ProtectedRoute, Unauthorized
│   │       ├── dashboard/          # KPIs, gráficos Chart.js, últimas operaciones
│   │       ├── profile/            # Modal de Perfil y Ajustes
│   │       ├── productos/          # Productos e Inventario unificado
│   │       ├── almacenes/          # Gestión de almacenes por sucursal (ubicación automática) y operaciones de stock
│   │       ├── categorias/         # Categorías de Productos y Servicios
│   │       ├── caja/               # Caja Inicio (saldos Efec./QR/Transf.), Arqueo físico, Ingresos y Egresos de Caja
│   │       ├── ventas/             # POS, historial, pagos mixtos y boletas panorámicas
│   │       ├── servicios_tecnicos/ # Órdenes 4 pasos, fotos, pagos mixtos y boletas panorámicas
│   │       ├── clientes/           # Gestión de clientes
│   │       ├── reportes_servicios/ # Reportes y exportación PDF/Excel de Servicios
│   │       ├── reportes_ventas/    # Reportes y exportación PDF/Excel de Ventas
│   │       ├── reportes_cobranzas/ # Reporte Cobranzas y Egresos de Caja (Desde/Hasta, PDF/Excel)
│   │       ├── reportes_inventario/# Kardex de inventario (solo consulta, auditoría y exportación PDF/Excel)
│   │       ├── sucursales/         # Gestión de sucursales
│   │       └── usuarios/           # Usuarios y Roles (roles de solo lectura)
│   └── README.md                   # Documentación detallada del frontend
│
└── frontend_old/                   # Versión anterior (HTML/Bootstrap/JS Vanilla - referencia)
```

---

## 🚀 Instalación y Configuración

### Requisitos Previos
- **Python 3.10+**
- **PostgreSQL 14+**
- **Node.js 20+** y **npm**

### Backend

1. **Crear y activar entorno virtual**
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\activate
   ```

2. **Instalar dependencias**
   ```powershell
   pip install -r requirements.txt
   ```

3. **Configurar variables de entorno (`backend/.env`)**
   ```env
   SECRET_KEY=tu_clave_secreta_aqui
   DEBUG=True
   DATABASE_URL=postgres://postgres:tu_password@localhost:5432/mcmatias
   ALLOWED_HOSTS=127.0.0.1,localhost,0.0.0.0,<TU_IP_LOCAL>
   ```

4. **Ejecutar migraciones e iniciar servidor**
   ```powershell
   python manage.py migrate
   python manage.py runserver 0.0.0.0:8001
   ```

### Frontend

1. **Instalar dependencias**
   ```powershell
   cd frontend
   npm install
   ```

2. **Configurar `frontend/.env`**
   ```env
   VITE_API_BASE_URL=http://<TU_IP_LOCAL>:8001/api
   ```

3. **Iniciar en desarrollo**
   ```powershell
   npm run dev
   ```
   Accede a `http://localhost:5173`.

### 🔑 Credenciales de Acceso (Desarrollo Local)

| Rol | Correo / Usuario | Contraseña |
| :--- | :--- | :--- |
| **Super Administrador** (`numero_rol: 1`) | `admin@gmail.com` | `Admin1234!` |

> ⚠️ Cambia estas credenciales antes de desplegar en producción.

---

## 📚 Documentación

- **[Backend README](backend/readme_backend.md)** - Guía técnica, RBAC, PostgreSQL y endpoints
- **[Guía de Despliegue en Dokploy](backend/docs/guia_deploy_dokploy.md)** - Despliegue del backend en Dokploy (Railpack, PostgreSQL, WhiteNoise y Volume Mounts)
- **[Frontend README](frontend/README.md)** - Arquitectura Feature-Based, módulos y scripts
- **[Endpoints API](backend/instrucciones/endpoints.md)** - Ejemplos de peticiones
- **Swagger UI**: `http://127.0.0.1:8001/api/schema/swagger-ui/`

---

## 🎯 Estado de Migración y Roadmap

### ✅ Completado
- [x] Migración de base de datos MySQL → **PostgreSQL** con zona horaria `America/La_Paz`
- [x] Nuevo Frontend **React 19 + Vite + TypeScript + Tailwind CSS v4** (Feature-Based)
- [x] Autenticación JWT con auto-refresh, RBAC completo y Modal de Perfil/Ajustes
- [x] Dashboard con KPIs reales y 4 gráficos Chart.js (Día/Mes)
- [x] **Productos e Inventario unificado** (stock por almacén/sucursal, stock ilimitado, fotos + cámara + eliminar foto)
- [x] **Almacenes por Sucursal** (`/almacenes`) y **Reportes de Inventario / Kardex** (`/reportes-inventario`: ingresos, ajustes, cambios de almacén en misma sucursal y trazabilidad de ventas)
- [x] **Caja Inicio y Arqueo de Caja** (`/caja-inicio`): apertura diaria con saldos iniciales por medio (**Efectivo**, **Banca Móvil / QR**, **Transferencia / Banco**), registro obligatorio de órdenes en caja abierta, **Ingresos** (cambio, reposición y devolución de vueltos) y **Egresos** con nota obligatoria, y cotejo físico al cierre
- [x] **Cobranzas y Egresos de Caja** (`/reportes-cobranzas`): salidas de dinero con nota obligatoria, rango Desde–Hasta y exportación PDF/Excel
- [x] **Categorías de Productos** y **Categorías de Servicios** independientes
- [x] **Ventas (POS)** con pasos numerados, pagos **Efectivo / QR / Mixto**, anulación y boletas panorámicas (`21×9 cm`) por defecto
- [x] **Servicios Técnicos** (4 pasos, 3 fotos, pagos **Efectivo / QR / Mixto**, anulación y boletas panorámicas `21.5×9 cm` por defecto)
- [x] **Reportes de Servicios Técnicos** (`/reportes-servicios`) y **Reportes de Ventas** (`/reportes-ventas`) con gráficos Chart.js y exportación PDF/Excel estilizada
- [x] **Clientes**, **Sucursales** y **Usuarios y Roles** (roles de solo lectura, edición de contraseña corregida)
- [x] UI v2.0: Login con partículas tecnológicas, animaciones en Sidebar, tema claro por defecto y búsqueda 100% server-side

> ✅ **Migración del Frontend Completada al 100%**: todos los módulos planificados están implementados en `frontend/`.

---

## 📄 Licencia

Distribuido bajo la Licencia MIT.
