# Frontend SPA - MCMatias

Interfaz moderna de **MCMatias** construida con **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **Axios**, **SweetAlert2**, **Lucide React** y **Chart.js**, siguiendo una arquitectura **Feature-Based** con estética AdminLTE y soporte completo para modo claro/oscuro.

> La versión anterior del frontend (HTML/Bootstrap 5/JS Vanilla) se mantiene archivada como referencia en `../frontend_old/`.

---

## 🛠 Stack Tecnológico

- **React 19** + **TypeScript** (configuración estricta: `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Vite 8** con alias `@/` apuntando a `src/`
- **Tailwind CSS v4** (`@tailwindcss/vite`, variante `dark` por clase)
- **React Router** (rutas protegidas por autenticación y RBAC)
- **Axios** (interceptores JWT con refresh automático en cola ante `401`)
- **Lucide React** (iconos), **SweetAlert2** (alertas y confirmaciones), **Chart.js** (gráficos del Dashboard)

---

## 📂 Arquitectura Feature-Based

```
frontend/src/
├── app/
│   └── router.tsx                  # Definición de rutas, RBAC y redirecciones
├── layouts/
│   └── AdminLayout/                # Layout principal estilo AdminLTE
│       ├── AdminLayout.tsx
│       ├── Sidebar.tsx
│       ├── Header.tsx              # Breadcrumb, sucursal, tema oscuro y menú de Perfil/Ajustes
│       ├── Footer.tsx
│       └── sidebarConfig.ts        # Menú dinámico filtrado por rol
├── shared/
│   ├── api/axiosClient.ts          # Instancia Axios + refresh token JWT
│   ├── components/                 # Pagination, Loader, CameraCaptureModal, ComingSoonPage
│   ├── context/ThemeContext.tsx    # Estado global de modo claro/oscuro
│   ├── rbac/permissions.ts         # Matriz de permisos por numero_rol (1..5)
│   └── utils/                      # alerts.ts (SweetAlert2), formatters.ts (Bs, America/La_Paz)
└── features/
    ├── auth/                       # Login v2.0 (partículas tecnológicas), AuthContext, ProtectedRoute
    ├── dashboard/                  # 4 KPIs, 4 gráficos Chart.js (Día/Mes), últimas operaciones
    ├── profile/                    # Modal de Perfil y Ajustes (usuario, contraseña, sucursal)
    ├── productos/                  # Productos e Inventario unificado (stock ilimitado, fotos/cámara)
    ├── almacenes/                  # CRUD de Almacenes (ubicación automática) + Ingreso, Cambio de Almacén y Ajuste
    ├── categorias/                 # Categorías de Productos y Categorías de Servicios
    ├── caja/                       # Caja Inicio (saldos Efec./QR/Transf.), Arqueo, Ingresos y Egresos
    ├── ventas/                     # POS en 2 paneles, pagos Efectivo/QR/Mixto, boletas panorámicas
    ├── servicios_tecnicos/         # Flujo secuencial (libre p/ Super Admin), bloqueo de cobro, insumos múltiples y boletas
    ├── clientes/                   # CRUD con búsqueda server-side y soft delete
    ├── reportes_servicios/         # KPIs, 5 gráficos, tabla de insumos/utilidad, anulados en rojo y PDF/Excel
    ├── reportes_ventas/            # KPIs, 6 gráficos Chart.js y exportación PDF/Excel
    ├── reportes_cobranzas/         # Reporte Cobranzas y Egresos de Caja (Desde/Hasta, sucursal, PDF/Excel)
    ├── reportes_inventario/        # Kardex (solo consulta, auditoría y exportación PDF/Excel)
    ├── sucursales/                 # CRUD con búsqueda server-side y soft delete
    └── usuarios/                   # Usuarios y Roles unificado (roles de solo lectura)
```

---

## 📦 Módulos y Rutas

| Ruta | Módulo | Estado |
|---|---|---|
| `/login` | Inicio de Sesión (`v2.0` con partículas tecnológicas) | ✅ Implementado |
| `/dashboard` | Dashboard (KPIs + Gráficos) | ✅ Implementado |
| `/productos` | Productos e Inventario (unificado; `/inventario` redirige aquí) | ✅ Implementado |
| `/almacenes` | Almacenes por Sucursal | ✅ Implementado |
| `/categorias-productos` | Categorías de Productos | ✅ Implementado |
| `/caja-inicio` | Caja Inicio, Arqueo Físico, Ingresos y Egresos de Caja | ✅ Implementado |
| `/ventas` | Ventas / Punto de Venta (POS) | ✅ Implementado |
| `/boleta-ventas/:id` | Impresión de Boleta de Venta (Panorámica 21×9 cm por defecto) | ✅ Implementado |
| `/servicios-tecnicos` | Servicios Técnicos | ✅ Implementado |
| `/boleta-servicio/:id` | Impresión de Boleta de Servicio (Panorámica 21.5×9 cm por defecto) | ✅ Implementado |
| `/categorias-servicios` | Categorías de Servicios Técnicos | ✅ Implementado |
| `/clientes` | Clientes | ✅ Implementado |
| `/sucursales` | Sucursales | ✅ Implementado |
| `/usuarios` | Usuarios y Roles (unificado; `/roles` redirige aquí) | ✅ Implementado |
| `/reportes-servicios` | Reportes de Servicios Técnicos | ✅ Implementado |
| `/reportes-ventas` | Reportes de Ventas | ✅ Implementado |
| `/reportes-cobranzas` | Reporte Cobranzas y Egresos de Caja | ✅ Implementado |
| `/reportes-inventario` | Reportes e Historial de Inventario (Kardex) | ✅ Implementado |

---

## ⚙️ Variables de Entorno

Crea o edita `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8001/api
```

Para acceder desde otros dispositivos en tu red local, reemplaza `127.0.0.1` por la IP local del equipo donde corre el backend Django (`runserver 0.0.0.0:8001`).

---

## 🚀 Scripts Disponibles

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo (Vite HMR)
npm run dev

# Validación de tipos TypeScript + build de producción
npm run build

# Previsualizar build de producción
npm run preview

# Linter
npm run lint
```

---

## 🧭 Convenciones Clave del Proyecto

- **Búsqueda 100% Backend**: Todos los listados buscan mediante `?search=` contra la API con debounce de `300ms` y cancelación con `AbortController`.
- **Soft Delete Uniforme**: Productos, Categorías, Clientes, Sucursales y Usuarios usan desactivación lógica (`activo = false`) con opción de mostrar inactivos y reactivar. Ventas y Servicios Técnicos usan anulación lógica con motivo.
- **Pagos Flexibles**: Tanto Ventas como Servicios Técnicos soportan **Efectivo**, **QR** y **Pago Mixto** con cálculo automático del saldo restante.
- **Tema Claro por defecto y Perfil**: La interfaz inicia en modo claro con alternancia a modo oscuro desde el Header, e incluye ícono de engranaje en el menú de perfil.
