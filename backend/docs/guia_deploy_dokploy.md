# Guía de Despliegue en Dokploy - MCMatias Backend

Esta guía documenta los pasos oficiales de configuración, aprovisionamiento y despliegue del backend principal de **MCMatias** (Django 6.0.1 + Django REST Framework + SimpleJWT + PostgreSQL + WhiteNoise + Gunicorn + Almacenamiento Local Persistente con Volume Mounts) en la plataforma **Dokploy** (PaaS self-hosted en VPS basado en Docker y Traefik).

---

## 1. Conexión del Repositorio y Configuración General (General)

En la sección **Provider** y ajustes de compilación del servicio de aplicación en Dokploy:

| Campo | Configuración Recomendada | Descripción Técnica |
| :--- | :--- | :--- |
| **Provider** | `GitHub` (o Git Provider configurado) | Origen del repositorio de código fuente. |
| **Repository** | `tu-usuario/mcmatias` | Repositorio oficial del proyecto MCMatias. |
| **Branch** | `main` | Rama de producción estable. |
| **Build Path** | `/backend` | Subdirectorio del backend Django dentro del monorepositorio. |
| **Trigger Type** | `On Push` | Despliegue continuo ante cada commit a la rama `main`. |
| **Autodeploy** | `Activado` (On) | Reconstruye y despliega automáticamente. |
| **Watch Paths** | `backend/**` | Limita el autodeploy para que solo reconstruya el backend cuando haya cambios dentro de su carpeta en el monorepo (evita despliegues innecesarios al editar el frontend React). |
| **Enable Submodules** | `Desactivado` (Off) | El monorepo integra los subproyectos directamente sin submódulos Git. |

---

## 2. Tipo de Compilación (Build Type - Railpack)

Dokploy cuenta con el motor **Railpack** (sucesor moderno y mantenido de Nixpacks) para detectar y preparar entornos Python de forma automatizada:

| Parámetro | Valor | Justificación Técnica |
| :--- | :--- | :--- |
| **Build Type** | **Railpack** | Detecta automáticamente `requirements.txt`, configura el entorno virtual de Python 3.12+ e instala librerías necesarias para `psycopg`, `Pillow` y `cryptography`. |
| **Publish Directory** | *(Completamente Vacío)* | **Crítico:** Debe dejarse en blanco. Este parámetro es exclusivo para SPAs estáticos (React/Vite). Django se ejecuta como servicio WSGI dinámico con Gunicorn. |

---

## 3. Comando de Arranque y Migraciones (Pestaña "Advanced")

Para ejecutar en secuencia automatizada la recolección de estáticos (`collectstatic`), la ejecución de migraciones de PostgreSQL (`migrate`), la inicialización idempotente de roles, sucursal y superusuario (`setup_initial_data`) y el arranque concurrente de **Gunicorn**, configura en la pestaña **Advanced** dentro de la tarjeta **Run Command**:

### Configuración en Dokploy UI (Advanced -> Run Command):

* **Command**:
  ```text
  sh
  ```
* **Arguments (Args)**:
  * Argumento 1:
    ```text
    -c
    ```
  * Argumento 2:
    ```text
    python manage.py collectstatic --no-input && python manage.py migrate && python manage.py setup_initial_data --create-superuser && gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers=2 --threads=4 --timeout=60
    ```

> [!TIP]
> **Optimización de Workers e Hilos (Concurrencia):**
> La configuración `--workers=2 --threads=4 --timeout=60` permite atender hasta **8 solicitudes HTTP simultáneas** (POS de ventas, registro de servicios técnicos con fotos y generación de reportes PDF/Excel) manteniendo un consumo de memoria RAM muy bajo (~250MB - 350MB) y evitando cortes por timeout.

> [!NOTE]
> **Inicialización Idempotente (`setup_initial_data`):**
> El comando `python manage.py setup_initial_data --create-superuser` verifica y crea únicamente si no existen:
> - Los 5 roles fijos del sistema (`Super Administrador`, `Administrador`, `Técnico`, `Cajero`, `Técnico y Cajero`).
> - La `Sucursal Central`.
> - El usuario inicial `admin@gmail.com` (contraseña temporal `Admin1234!`, **cámbiala inmediatamente en producción**). Si ya existe, no hace nada.
>
> Si ya restauraste un backup con tus usuarios reales, puedes omitir `--create-superuser` o usar solo `python manage.py setup_initial_data`.

---

## 4. Base de Datos PostgreSQL en Dokploy

Dokploy permite aprovisionar bases de datos PostgreSQL aisladas en un clic dentro de la red interna de Docker:

### 4.1 Crear el Contenedor de PostgreSQL
1. En el menú lateral izquierdo de Dokploy, ve a **Databases** > **Create Database** > **PostgreSQL**.
2. Asigna un nombre al servicio (ej. `mcmatias-postgres`) y nombre a la base de datos (ej. `mcmatias_db`).
3. Dokploy generará las credenciales y la URI interna de Docker:
   ```text
   postgresql://<usuario>:<password>@mcmatias-postgres:5432/mcmatias_db
   ```
4. Asigna esta URI a la variable `DATABASE_URL` del servicio backend.

> [!IMPORTANT]
> **Conexión Interna de Docker y Desactivación de SSL (`DB_SSL_REQUIRE=False`):**
> Al ejecutarse la base de datos dentro de Dokploy como contenedor hermano en la red interna de Docker, el motor PostgreSQL no utiliza certificados SSL en el puerto 5432. Para evitar el error `server does not support SSL, but SSL was required`, el backend soporta nativamente la variable de entorno:
> ```env
> DB_SSL_REQUIRE=False
> ```
> De esta forma, la cadena `DATABASE_URL` se mantiene limpia sin añadir parámetros manuales como `?sslmode=disable`.

### 4.2 Migración de Base de Datos Existente (Backup Local o Servidor Anterior)

Para migrar los productos, inventario, clientes, ventas, servicios técnicos, sucursales y usuarios históricos hacia Dokploy:

#### Paso A: Exportar Backup sin Propietarios
Genera el volcado SQL desde tu base PostgreSQL local excluyendo privilegios del usuario origen:
```bash
pg_dump -O -x -d "postgresql://postgres:tu_password@localhost:5432/mcmatias" -f backup_mcmatias.sql
```

#### Paso B: Restaurar en Dokploy
Conéctate a la base de datos de Dokploy (mediante DBeaver, pgAdmin o la terminal del contenedor) y restaura el archivo:
```bash
psql -d "postgresql://postgres:password@mcmatias-postgres:5432/mcmatias_db" -f backup_mcmatias.sql
```

#### Paso C: Corrección de Permisos en el Esquema `public`
Si al ejecutar `migrate` Django muestra errores de permisos de esquema, ejecuta en la consola SQL de Dokploy (reemplazando `postgres` por el usuario configurado en Dokploy):
```sql
ALTER DATABASE "mcmatias_db" OWNER TO postgres;
ALTER SCHEMA public OWNER TO postgres;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
ALTER USER postgres SET search_path TO public;
```

---

## 5. Variables de Entorno (Pestaña "Environment")

En la pestaña **Environment** de tu aplicación en Dokploy, ingresa las variables requeridas para producción:

```env
# ============================================================
# Modo de Ejecución y Seguridad
# ============================================================
DEBUG=False
SECRET_KEY=genera-aqui-una-clave-secreta-de-produccion-larga-y-segura
# Puedes usar * inicialmente o restringirlo a tu dominio exacto:
ALLOWED_HOSTS=*
CORS_ALLOW_ALL_ORIGINS=True

# OPCIONAL (solo si usarás /admin/ por HTTPS detrás de Traefik; Django NO acepta * aquí)
# CSRF_TRUSTED_ORIGINS=https://api.tudominio.com

# ============================================================
# Base de Datos PostgreSQL (Servicio interno de Dokploy)
# ============================================================
DATABASE_URL=postgresql://postgres:tu_password_segura@mcmatias-postgres:5432/mcmatias_db
DB_SSL_REQUIRE=False
```

> [!NOTE]
> **Aclaraciones de Seguridad, CORS, CSRF y Zona Horaria:**
> - **`ALLOWED_HOSTS`**: acepta `*` (útil al desplegar por primera vez o si Dokploy hace *healthchecks* por IP interna). Una vez configurado tu dominio, se recomienda cambiarlo a `ALLOWED_HOSTS=api.tudominio.com,localhost,127.0.0.1`.
> - **`CORS_ALLOW_ALL_ORIGINS=True`**: puede mantenerse en `True`, ya que el frontend React se autentica mediante **JWT** (`Authorization: Bearer ...`).
> - **`CSRF_TRUSTED_ORIGINS` (Opcional)**: **no acepta `*`** en Django (exige esquema `https://` y dominio, o subdominio comodín tipo `https://*.tudominio.com`). Si no vas a iniciar sesión en `/admin/`, puedes **omitir o dejar vacía** esta variable sin afectar al frontend ni a la API.
> - **Zona Horaria y Estáticos**: el backend opera con zona horaria `America/La_Paz` (Bolivia, UTC-4) y sirve estáticos con **WhiteNoise** (`CompressedStaticFilesStorage`) desde `/app/staticfiles`.

---

## 6. Almacenamiento Persistente de Imágenes (Pestaña "Advanced" -> Mounts)

Django guarda los archivos subidos (fotos de productos y fotografías de equipos en servicios técnicos) en el directorio `/app/media` dentro del contenedor y los sirve públicamente bajo `/media/` incluso con `DEBUG=False` mediante `django.views.static.serve`.

Para evitar que las imágenes se borren en cada reconstrucción o *redeploy* del contenedor, **es obligatorio montar un volumen persistente en Dokploy**:

1. En tu servicio backend de Dokploy, ve a la pestaña **Advanced**.
2. Ubica la tarjeta **Mounts** y haz clic en **Add Mount**.
3. Selecciona el tipo **Volume Mount** y configura:

| Parámetro | Valor | Descripción |
| :--- | :--- | :--- |
| **Type** | `Volume Mount` | Volumen gestionado y persistente administrado por Docker/Dokploy. |
| **Volume Name** | `mcmatias_media` | Nombre identificador del volumen persistente (puedes usar un sufijo por entorno o sede, ej. `mcmatias_media_prod`, sin requerir cambios en el código). |
| **Mount Path** | `/app/media` | **Crítico:** Ruta exacta dentro del contenedor donde Django apunta `MEDIA_ROOT` (`os.path.join(BASE_DIR, 'media')`). |

4. Haz clic en **Create / Save**.

> [!IMPORTANT]
> **Estructura de Carpetas Persistidas en `/app/media`:**
> - `uploads/images/` — Fotografías de **Productos** (`foto_producto`) y **Servicios Técnicos** (`foto_1`, `foto_2`, `foto_3`).
>
> El límite máximo de carga configurado en Django es de **10 MB** (`DATA_UPLOAD_MAX_MEMORY_SIZE` y `FILE_UPLOAD_MAX_MEMORY_SIZE`).

---

## 7. Configuración de Dominio y Certificado SSL (Pestaña "Domains")

Traefik gestiona automáticamente el enrutamiento inverso y la emisión de certificados SSL gratuitos de Let's Encrypt:

| Parámetro | Valor de Configuración | Explicación Técnica |
| :--- | :--- | :--- |
| **Host** | `api.tudominio.com` | Dominio o subdominio asignado a la API de MCMatias. |
| **Path** | `/` | Enruta todas las solicitudes desde la raíz. |
| **Internal Path** | `/` | Ruta interna que recibirá Django. |
| **Strip Path** | `Desactivado` (Off) | **Crítico:** Mantener desactivado para no eliminar los prefijos `/api/...` ni `/media/...`. |
| **Container Port** | `8000` | **Crítico:** Debe ser exactamente el puerto `8000` definido en `--bind 0.0.0.0:8000` de Gunicorn. |
| **Custom Entrypoint** | `Desactivado` (Off) | Utiliza los puertos estándar 80 (HTTP) y 443 (HTTPS). |
| **HTTPS** | `Activado` (On) | Redirección forzada a HTTPS y emisión automática de certificado SSL. |
| **Certificate** | `Let's Encrypt` | Validación automática HTTP-01 mediante Traefik. |

> [!NOTE]
> **Configuración DNS previa:** Antes de activar HTTPS en Dokploy, crea un registro tipo **A** en tu proveedor de dominio (Cloudflare, cPanel, Namecheap, etc.) apuntando `api.tudominio.com` hacia la **dirección IP pública de tu servidor VPS**.

---

## 8. Conexión del Frontend SPA (React + Vite)

Una vez que la API responda correctamente por HTTPS, configura la variable de entorno del frontend (`frontend/.env` o en las variables del servicio frontend en Dokploy):

```env
VITE_API_BASE_URL=https://api.tudominio.com/api
```

---

## 9. Despliegue y Monitoreo de Salud

1. En la parte superior de Dokploy, haz clic en **Save** en cada pestaña modificada (**General**, **Advanced**, **Environment**, **Domains**).
2. Presiona el botón **Deploy** (o **Rebuild**).
3. Dirígete a la pestaña **Logs** para verificar el proceso:
   - Instalación exitosa de paquetes desde `requirements.txt` (incluyendo `psycopg`, `whitenoise` y `gunicorn`).
   - `collectstatic`: archivos estáticos de Django Admin, DRF y Swagger copiados en `staticfiles/`.
   - `migrate`: aplicación de todas las migraciones en PostgreSQL (incluyendo `0020`, `0021` y `0022`).
   - `setup_initial_data`: confirmación de los 5 roles del sistema y `Sucursal Central`.
   - Arranque final de Gunicorn:
     ```text
     [INFO] Listening at: http://0.0.0.0:8000 (PID ...)
     [INFO] Using worker: gthread
     [INFO] Booting worker with pid: ...
     ```
4. **Validación en navegador:**
   - Panel administrativo: `https://api.tudominio.com/admin/`
   - Documentación interactiva (Swagger UI): `https://api.tudominio.com/api/schema/swagger-ui/`
   - Autenticación JWT: `POST https://api.tudominio.com/api/token/`
   - **Persistencia de imágenes**: Sube una foto de prueba a un producto, verifica que cargue en `https://api.tudominio.com/media/uploads/images/...`, ejecuta un **Redeploy** en Dokploy y confirma que la imagen sigue accesible sin pérdida de datos.

---

*Guía Oficial de Despliegue MCMatias Backend - Dokploy VPS v1.0*
