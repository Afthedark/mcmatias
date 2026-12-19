from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone

# 1. Tabla de Roles
class Rol(models.Model):
    id_rol = models.AutoField(primary_key=True)
    nombre_rol = models.CharField(max_length=50, unique=True)
    numero_rol = models.IntegerField(unique=True, null=True, blank=True)

    class Meta:
        db_table = 'roles'
        managed = True

    def __str__(self):
        return self.nombre_rol

# 2. Tabla de Sucursales
class Sucursal(models.Model):
    id_sucursal = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=100)
    direccion = models.TextField(blank=True, null=True)
    numero_cel1 = models.CharField(max_length=20, blank=True, null=True)
    numero_cel2 = models.CharField(max_length=20, blank=True, null=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'sucursales'
        managed = True

    def __str__(self):
        return self.nombre

# 3. Tabla de Categorías
class Categoria(models.Model):
    TIPO_CHOICES = [
        ('producto', 'Producto'),
        ('servicio', 'Servicio'),
    ]
    id_categoria = models.AutoField(primary_key=True)
    nombre_categoria = models.CharField(max_length=100)
    tipo = models.CharField(max_length=10, choices=TIPO_CHOICES)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'categorias'
        unique_together = (('nombre_categoria', 'tipo'),)
        managed = True

    def __str__(self):
        return f"{self.nombre_categoria} ({self.tipo})"

# Manager para Usuario
class UsuarioManager(BaseUserManager):
    def create_user(self, correo_electronico, nombre_apellido, id_rol, id_sucursal, password=None):
        if not correo_electronico:
            raise ValueError('El usuario debe tener un correo electrónico')
        
        correo_electronico = self.normalize_email(correo_electronico)
        user = self.model(
            correo_electronico=correo_electronico,
            nombre_apellido=nombre_apellido,
            id_rol=id_rol,
            id_sucursal=id_sucursal
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, correo_electronico, nombre_apellido, password=None, **extra_fields):
        """
        Crea un superusuario. Auto-asigna:
        - Rol: Super Administrador (numero_rol=1)
        - Sucursal: Primera disponible
        
        Esto permite usar `python manage.py createsuperuser` de forma interactiva.
        """
        # Obtener o crear rol Super Administrador
        try:
            from api.models import Rol, Sucursal
            rol_super = Rol.objects.get(numero_rol=1)
        except Rol.DoesNotExist:
            raise ValueError(
                'No existe el rol Super Administrador (numero_rol=1). '
                'Ejecuta primero: python manage.py migrate'
            )
        
        # Obtener primera sucursal disponible
        try:
            sucursal = Sucursal.objects.filter(activo=True).first()
            if not sucursal:
                sucursal = Sucursal.objects.first()
            if not sucursal:
                raise Sucursal.DoesNotExist
        except Sucursal.DoesNotExist:
            raise ValueError(
                'No existe ninguna sucursal. '
                'Ejecuta primero: python manage.py migrate'
            )
        
        # Crear superusuario
        user = self.create_user(
            correo_electronico=correo_electronico,
            nombre_apellido=nombre_apellido,
            id_rol=rol_super,
            id_sucursal=sucursal,
            password=password
        )
        user.is_superuser = True
        user.is_staff = True  # Django requirement for admin
        user.save(using=self._db)
        return user


# 4. Tabla de Usuarios
class Usuario(AbstractBaseUser, PermissionsMixin):
    id_usuario = models.AutoField(primary_key=True)
    nombre_apellido = models.CharField(max_length=100)
    correo_electronico = models.EmailField(max_length=100, unique=True)
    # contraseña is handled by AbstractBaseUser as 'password'
    
    # FKs
    # Note: SQL says NOT NULL.
    # We use models.ForeignKey. 
    id_rol = models.ForeignKey(Rol, on_delete=models.RESTRICT, db_column='id_rol') 
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.RESTRICT, db_column='id_sucursal')
    
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Django Admin requirement
    is_staff = models.BooleanField(default=False)

    objects = UsuarioManager()

    USERNAME_FIELD = 'correo_electronico'
    REQUIRED_FIELDS = ['nombre_apellido'] # 'id_rol', 'id_sucursal' might be needed but CLI helper makes it hard.

    class Meta:
        db_table = 'usuarios'
        managed = True

    def __str__(self):
        return self.correo_electronico

# 5. Tabla de Clientes
class Cliente(models.Model):
    id_cliente = models.AutoField(primary_key=True)
    nombre_apellido = models.CharField(max_length=100)
    cedula_identidad = models.CharField(max_length=20, blank=True, null=True)
    celular = models.CharField(max_length=20, blank=True, null=True)
    otro_numero_celular = models.CharField(max_length=20, blank=True, null=True)
    correo_electronico = models.CharField(max_length=100, blank=True, null=True) 
    direccion = models.TextField(blank=True, null=True)
    fecha_registro = models.DateTimeField(auto_now_add=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'clientes'
        managed = True

    def __str__(self):
        return self.nombre_apellido

# 6. Tabla de Productos
class Producto(models.Model):
    id_producto = models.AutoField(primary_key=True)
    nombre_producto = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True, null=True)
    codigo_barras = models.CharField(max_length=100, unique=True, blank=True, null=True)
    id_categoria = models.ForeignKey(Categoria, on_delete=models.SET_NULL, null=True, db_column='id_categoria')
    
    # IMPORTANTE: El campo 'precio' se utiliza como PRECIO DE VENTA.
    # Se mantiene el nombre 'precio' para compatibilidad con código existente.
    precio = models.DecimalField(max_digits=10, decimal_places=2) 
    
    # Nuevo campo para el Costo del producto
    precio_compra = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    foto_producto = models.ImageField(upload_to='uploads/images/', blank=True, null=True)
    stock_ilimitado = models.BooleanField(default=False)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'productos'
        managed = True

    def __str__(self):
        return self.nombre_producto

# 6.5 Tabla de Almacenes (por Sucursal)
class Almacen(models.Model):
    id_almacen = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=100)
    ubicacion = models.CharField(max_length=255, blank=True, null=True)
    id_sucursal = models.ForeignKey(
        Sucursal,
        on_delete=models.RESTRICT,
        db_column='id_sucursal',
        related_name='almacenes',
    )
    es_principal = models.BooleanField(default=False)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'almacenes'
        unique_together = (('nombre', 'id_sucursal'),)
        managed = True
        ordering = ['-es_principal', 'nombre']

    def __str__(self):
        return f"{self.nombre} ({self.id_sucursal})"


# 7. Tabla de Inventario
class Inventario(models.Model):
    id_inventario = models.AutoField(primary_key=True)
    id_producto = models.ForeignKey(Producto, on_delete=models.CASCADE, db_column='id_producto')
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.CASCADE, db_column='id_sucursal')
    id_almacen = models.ForeignKey(
        Almacen,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_almacen',
        related_name='inventarios',
    )
    cantidad = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'inventario'
        unique_together = (('id_producto', 'id_almacen'),)
        managed = True

# 8. Tabla de Ventas
class Venta(models.Model):
    METODO_PAGO_CHOICES = [
        ('Efectivo', 'Efectivo'),
        ('QR', 'QR'),
        ('Mixto', 'Mixto'),
    ]
    ESTADO_CHOICES = [
        ('Completada', 'Completada'),
        ('Anulada', 'Anulada'),
    ]
    id_venta = models.AutoField(primary_key=True)
    numero_boleta = models.CharField(max_length=20, unique=True, blank=True, null=True)
    id_cliente = models.ForeignKey(Cliente, on_delete=models.SET_NULL, null=True, db_column='id_cliente')
    id_usuario = models.ForeignKey(Usuario, on_delete=models.RESTRICT, db_column='id_usuario')
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.RESTRICT, db_column='id_sucursal')
    id_caja = models.ForeignKey(
        'CajaInicio',
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_caja',
        related_name='ventas',
    )
    fecha_venta = models.DateTimeField(auto_now_add=True)
    total_venta = models.DecimalField(max_digits=10, decimal_places=2)
    tipo_pago = models.CharField(max_length=20, choices=METODO_PAGO_CHOICES, default='Efectivo')
    monto_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    monto_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    # Campos para anulación
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='Completada')
    motivo_anulacion = models.TextField(blank=True, null=True)
    fecha_anulacion = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'ventas'
        managed = True

    def save(self, *args, **kwargs):
        """Auto-genera numero_boleta con formato VTA-YYYY-XXXXX"""
        if not self.numero_boleta:
            año_actual = timezone.localdate().year
            
            ultimo = Venta.objects.filter(
                numero_boleta__startswith=f'VTA-{año_actual}-'
            ).order_by('-numero_boleta').first()
            
            if ultimo:
                try:
                    num = int(ultimo.numero_boleta.split('-')[2])
                except (IndexError, ValueError):
                    num = 0
                self.numero_boleta = f"VTA-{año_actual}-{num + 1:05d}"
            else:
                self.numero_boleta = f"VTA-{año_actual}-00001"
        
        super().save(*args, **kwargs)

# 9. Tabla de Detalle de Ventas
class DetalleVenta(models.Model):
    id_detalle_venta = models.AutoField(primary_key=True)
    id_venta = models.ForeignKey(Venta, on_delete=models.CASCADE, db_column='id_venta')
    id_producto = models.ForeignKey(Producto, on_delete=models.RESTRICT, db_column='id_producto')
    cantidad = models.IntegerField()
    precio_venta = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Snapshot del costo en el momento de la venta (para reportes históricos precisos)
    costo_unitario = models.DecimalField(
        max_digits=10, 
        decimal_places=2, 
        default=0,
        help_text="Costo del producto al momento de la venta"
    )

    class Meta:
        db_table = 'detalle_venta'
        managed = True

# 10. Tabla de Servicios Técnicos
class ServicioTecnico(models.Model):
    METODO_PAGO_CHOICES = [
        ('Efectivo', 'Efectivo'),
        ('QR', 'QR'),
        ('Mixto', 'Mixto'),
    ]
    ESTADO_CHOICES = [
        ('Recibido', 'Recibido'),
        ('En Reparación', 'En Reparación'),
        ('Para Retirar', 'Para Retirar'),
        ('Entregado', 'Entregado'),
        ('Anulado', 'Anulado'),
    ]
    id_servicio = models.AutoField(primary_key=True)
    numero_servicio = models.CharField(max_length=20, unique=True, blank=True, null=True)
    id_cliente = models.ForeignKey(Cliente, on_delete=models.RESTRICT, db_column='id_cliente')
    id_usuario = models.ForeignKey(Usuario, on_delete=models.RESTRICT, db_column='id_usuario')
    # Información del dispositivo
    marca_dispositivo = models.CharField(max_length=100, blank=True, null=True)
    modelo_dispositivo = models.CharField(max_length=100, blank=True, null=True)
    # Descripción y categoría del servicio
    descripcion_problema = models.TextField(blank=True, null=True)
    id_categoria = models.ForeignKey(Categoria, on_delete=models.SET_NULL, null=True, db_column='id_categoria')
    costo_estimado = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    costo_repuesto = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    adelanto = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    saldo = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    # Método de pago (Efectivo, QR o Mixto)
    tipo_pago = models.CharField(max_length=20, choices=METODO_PAGO_CHOICES, default='Efectivo')
    monto_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    monto_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0, blank=True, null=True)
    # Fechas y estado
    fecha_inicio = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='Recibido')
    # Relaciones
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.RESTRICT, db_column='id_sucursal')
    id_caja = models.ForeignKey(
        'CajaInicio',
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_caja',
        related_name='servicios_tecnicos',
    )
    # Fotos del problema
    foto_1 = models.ImageField(upload_to='uploads/images/', blank=True, null=True)
    foto_2 = models.ImageField(upload_to='uploads/images/', blank=True, null=True)
    foto_3 = models.ImageField(upload_to='uploads/images/', blank=True, null=True)
    # Técnico asignado
    id_tecnico_asignado = models.ForeignKey(
        Usuario,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        db_column='id_tecnico_asignado',
        related_name='servicios_asignados'
    )
    # Fecha de entrega (auto-capturada al cambiar estado a 'Entregado')
    fecha_entrega = models.DateTimeField(null=True, blank=True)
    # Campos para anulación
    motivo_anulacion = models.TextField(blank=True, null=True)
    fecha_anulacion = models.DateTimeField(blank=True, null=True)
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'servicios_tecnicos'
        managed = True

    def save(self, *args, **kwargs):
        """Auto-genera numero_servicio con formato ST-YYYY-XXXXX"""
        if not self.numero_servicio:
            año_actual = timezone.localdate().year
            
            # Buscar último servicio del año actual
            ultimo = ServicioTecnico.objects.filter(
                numero_servicio__startswith=f'ST-{año_actual}-'
            ).order_by('-numero_servicio').first()
            
            if ultimo:
                try:
                    num = int(ultimo.numero_servicio.split('-')[2])
                except (IndexError, ValueError):
                    num = 0
                self.numero_servicio = f"ST-{año_actual}-{num + 1:05d}"
            else:
                # Primer servicio del año
                self.numero_servicio = f"ST-{año_actual}-00001"
        
        super().save(*args, **kwargs)


class InsumoServicio(models.Model):
    id_insumo = models.AutoField(primary_key=True)
    id_servicio = models.ForeignKey(
        ServicioTecnico,
        on_delete=models.CASCADE,
        db_column='id_servicio',
        related_name='insumos',
    )
    nombre = models.CharField(max_length=150)
    costo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'insumos_servicio'
        managed = True
        ordering = ['id_insumo']

    def __str__(self):
        return f"{self.nombre} (Bs {self.costo})"


class PagoServicio(models.Model):
    CONCEPTO_CHOICES = [
        ('Adelanto', 'Adelanto'),
        ('Liquidación', 'Liquidación'),
    ]
    ESTADO_CHOICES = [
        ('Activo', 'Activo'),
        ('Anulado', 'Anulado'),
    ]
    id_pago = models.AutoField(primary_key=True)
    id_servicio = models.ForeignKey(
        ServicioTecnico,
        on_delete=models.CASCADE,
        db_column='id_servicio',
        related_name='pagos',
    )
    id_caja = models.ForeignKey(
        'CajaInicio',
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_caja',
        related_name='pagos_servicios',
    )
    id_usuario = models.ForeignKey(
        Usuario,
        on_delete=models.RESTRICT,
        db_column='id_usuario',
        related_name='pagos_servicios_registrados',
    )
    id_sucursal = models.ForeignKey(
        Sucursal,
        on_delete=models.RESTRICT,
        db_column='id_sucursal',
        related_name='pagos_servicios',
    )
    concepto = models.CharField(max_length=20, choices=CONCEPTO_CHOICES, default='Adelanto')
    monto = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tipo_pago = models.CharField(
        max_length=20,
        choices=ServicioTecnico.METODO_PAGO_CHOICES,
        default='Efectivo',
    )
    monto_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    monto_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    fecha_pago = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=15, choices=ESTADO_CHOICES, default='Activo')

    class Meta:
        db_table = 'pagos_servicios'
        managed = True
        ordering = ['fecha_pago', 'id_pago']

    def __str__(self):
        return f"{self.concepto} Bs {self.monto} ({self.id_servicio.numero_servicio})"


class CajaInicio(models.Model):
    ESTADO_CHOICES = [
        ('Abierta', 'Abierta'),
        ('Cerrada', 'Cerrada'),
    ]

    id_caja = models.AutoField(primary_key=True)
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.RESTRICT, db_column='id_sucursal')
    id_usuario = models.ForeignKey(Usuario, on_delete=models.RESTRICT, db_column='id_usuario')
    fecha_jornada = models.DateField(default=timezone.localdate)
    hora_apertura = models.DateTimeField(auto_now_add=True)
    monto_inicial = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    monto_inicial_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    monto_inicial_transferencia = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    observaciones = models.TextField(blank=True, null=True)
    estado = models.CharField(max_length=15, choices=ESTADO_CHOICES, default='Abierta')
    fecha_cierre = models.DateTimeField(null=True, blank=True)
    monto_cierre = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    # Snapshot de Arqueo al cerrar jornada
    ventas_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    ventas_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    servicios_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    servicios_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    egresos_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    egresos_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    ingresos_efectivo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    ingresos_qr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    monto_esperado = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    diferencia = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    class Meta:
        db_table = 'caja_inicio'
        managed = True
        ordering = ['-hora_apertura']

    def __str__(self):
        return f"Caja #{self.id_caja} - {self.id_sucursal} ({self.fecha_jornada}) [{self.estado}]"


class EgresoCaja(models.Model):
    CATEGORIA_CHOICES = [
        ('Insumos/Repuestos', 'Insumos/Repuestos'),
        ('Gastos Operativos', 'Gastos Operativos'),
        ('Proveedores', 'Proveedores'),
        ('Servicios Básicos', 'Servicios Básicos'),
        ('Transporte', 'Transporte'),
        ('Retiro de Caja', 'Retiro de Caja'),
        ('Otros', 'Otros'),
    ]
    METODO_CHOICES = [
        ('Efectivo', 'Efectivo'),
        ('QR', 'QR'),
    ]
    ESTADO_CHOICES = [
        ('Activo', 'Activo'),
        ('Anulado', 'Anulado'),
    ]

    id_egreso = models.AutoField(primary_key=True)
    id_caja = models.ForeignKey(
        CajaInicio,
        on_delete=models.RESTRICT,
        db_column='id_caja',
        related_name='egresos',
    )
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.RESTRICT, db_column='id_sucursal')
    id_usuario = models.ForeignKey(Usuario, on_delete=models.RESTRICT, db_column='id_usuario')
    fecha_egreso = models.DateTimeField(auto_now_add=True)
    concepto = models.CharField(max_length=150)
    categoria = models.CharField(max_length=40, choices=CATEGORIA_CHOICES, default='Gastos Operativos')
    monto = models.DecimalField(max_digits=10, decimal_places=2)
    metodo_pago = models.CharField(max_length=20, choices=METODO_CHOICES, default='Efectivo')
    numero_comprobante = models.CharField(max_length=50, blank=True, null=True)
    nota = models.TextField()
    estado = models.CharField(max_length=15, choices=ESTADO_CHOICES, default='Activo')
    motivo_anulacion = models.TextField(blank=True, null=True)
    fecha_anulacion = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'egresos_caja'
        managed = True
        ordering = ['-fecha_egreso']

    def __str__(self):
        return f"Egreso #{self.id_egreso} - {self.concepto} (Bs {self.monto})"


class IngresoCaja(models.Model):
    CATEGORIA_CHOICES = [
        ('Devolución de Vuelto', 'Devolución de Vuelto'),
        ('Cambio / Sencillo', 'Cambio / Sencillo'),
        ('Reposición de Fondos', 'Reposición de Fondos'),
        ('Otros', 'Otros'),
    ]
    METODO_CHOICES = [
        ('Efectivo', 'Efectivo'),
        ('QR', 'QR'),
    ]
    ESTADO_CHOICES = [
        ('Activo', 'Activo'),
        ('Anulado', 'Anulado'),
    ]

    id_ingreso = models.AutoField(primary_key=True)
    id_caja = models.ForeignKey(
        CajaInicio,
        on_delete=models.RESTRICT,
        db_column='id_caja',
        related_name='ingresos',
    )
    id_sucursal = models.ForeignKey(Sucursal, on_delete=models.RESTRICT, db_column='id_sucursal')
    id_usuario = models.ForeignKey(Usuario, on_delete=models.RESTRICT, db_column='id_usuario')
    fecha_ingreso = models.DateTimeField(auto_now_add=True)
    concepto = models.CharField(max_length=150)
    categoria = models.CharField(max_length=40, choices=CATEGORIA_CHOICES, default='Cambio / Sencillo')
    monto = models.DecimalField(max_digits=10, decimal_places=2)
    metodo_pago = models.CharField(max_length=20, choices=METODO_CHOICES, default='Efectivo')
    numero_comprobante = models.CharField(max_length=50, blank=True, null=True)
    nota = models.TextField()
    estado = models.CharField(max_length=15, choices=ESTADO_CHOICES, default='Activo')
    motivo_anulacion = models.TextField(blank=True, null=True)
    fecha_anulacion = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'ingresos_caja'
        managed = True
        ordering = ['-fecha_ingreso']

    def __str__(self):
        return f"Ingreso #{self.id_ingreso} - {self.concepto} (Bs {self.monto})"


class MovimientoInventario(models.Model):
    TIPO_CHOICES = [
        ('Ingreso', 'Ingreso'),
        ('Cambio de Almacén (Salida)', 'Cambio de Almacén (Salida)'),
        ('Cambio de Almacén (Entrada)', 'Cambio de Almacén (Entrada)'),
        ('Ajuste', 'Ajuste'),
        ('Venta', 'Venta'),
        ('Anulación Venta', 'Anulación Venta'),
    ]

    id_movimiento = models.AutoField(primary_key=True)
    id_producto = models.ForeignKey(
        Producto,
        on_delete=models.RESTRICT,
        db_column='id_producto',
        related_name='movimientos',
    )
    id_sucursal = models.ForeignKey(
        Sucursal,
        on_delete=models.RESTRICT,
        db_column='id_sucursal',
        related_name='movimientos_inventario',
    )
    id_sucursal_destino = models.ForeignKey(
        Sucursal,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_sucursal_destino',
        related_name='movimientos_inventario_destino',
    )
    id_almacen = models.ForeignKey(
        Almacen,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_almacen',
        related_name='movimientos_almacen',
    )
    id_almacen_destino = models.ForeignKey(
        Almacen,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column='id_almacen_destino',
        related_name='movimientos_almacen_destino',
    )
    id_usuario = models.ForeignKey(
        Usuario,
        on_delete=models.RESTRICT,
        db_column='id_usuario',
        related_name='movimientos_inventario',
    )
    tipo_movimiento = models.CharField(max_length=40, choices=TIPO_CHOICES)
    cantidad = models.IntegerField()
    stock_anterior = models.IntegerField()
    stock_nuevo = models.IntegerField()
    motivo = models.TextField()
    referencia = models.CharField(max_length=60, blank=True, null=True)
    fecha_movimiento = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'movimientos_inventario'
        managed = True
        ordering = ['-fecha_movimiento']

    def __str__(self):
        return f"{self.tipo_movimiento} - {self.id_producto} ({self.cantidad})"
