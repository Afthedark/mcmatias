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
- **Modal de Perfil y Ajustes** accesible desde el Header (actualización de datos personales, contraseña y configuración de sucursal).
- **Tema Claro / Oscuro** persistente en toda la interfaz estilo AdminLTE.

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
- Estados: `En Reparación`, `Para Retirar`, `Entregado` y `Anulado`.
- Pagos en **Efectivo**, **QR** o **Pago Mixto**, con soporte de adelantos y saldo pendiente.
- Filtro `Todos` / `Mis Servicios` según rol, búsqueda server-side y numeración automática (`ST-YYYY-XXXXX`).
- **Boletas imprimibles** en formatos **80mm**, **A4** y **21.5×9 cm** (`/boleta-servicio/:id`).

### 🏷️ Categorías, 👥 Clientes, 🏢 Sucursales y 👤 Usuarios y Roles
- **Categorías de Productos** (`/categorias-productos`) y **Categorías de Servicios** (`/categorias-servicios`) independientes con búsqueda server-side y soft delete.
- **Clientes** (`/clientes`): búsqueda server-side en 4 campos (nombre, CI, celular, correo), soft delete y reactivación.
- **Sucursales** (`/sucursales`): CRUD completo con búsqueda server-side, soft delete y reactivación.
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
│   │       ├── auth/               # Login, ProtectedRoute, Unauthorized
│   │       ├── dashboard/          # KPIs, gráficos Chart.js, últimas operaciones
│   │       ├── profile/            # Modal de Perfil y Ajustes
│   │       ├── productos/          # Productos e Inventario unificado
│   │       ├── categorias/         # Categorías de Productos y Servicios
│   │       ├── ventas/             # POS, historial, pagos mixtos y boletas
│   │       ├── servicios_tecnicos/ # Órdenes 4 pasos, fotos, pagos mixtos y boletas
│   │       ├── clientes/           # Gestión de clientes
│   │       ├── sucursales/         # Gestión de sucursales
│   │       └── usuarios/           # Usuarios y Roles (solo lectura)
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
- [x] **Productos e Inventario unificado** (stock por sucursal, stock ilimitado, fotos + cámara + eliminar foto)
- [x] **Categorías de Productos** y **Categorías de Servicios** independientes
- [x] **Ventas (POS)** con pasos numerados, pagos **Efectivo / QR / Mixto**, anulación y boletas imprimibles
- [x] **Servicios Técnicos** (4 pasos, 3 fotos, pagos **Efectivo / QR / Mixto**, anulación y boletas imprimibles)
- [x] **Clientes**, **Sucursales** y **Usuarios y Roles** (roles de solo lectura)
- [x] Búsqueda 100% server-side y Soft Delete estandarizado en todos los módulos

### 🚧 Pendiente por Migrar al Nuevo Frontend
- [ ] Módulo **Reportes de Servicios Técnicos** (`/reportes-servicios`)
- [ ] Módulo **Reportes de Ventas** (`/reportes-ventas`)

---

## 📄 Licencia

Distribuido bajo la Licencia MIT.
