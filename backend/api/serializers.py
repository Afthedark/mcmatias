import json
from decimal import Decimal, InvalidOperation
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import (
    Rol, Sucursal, Almacen, Categoria, Usuario, Cliente, Producto, 
    Inventario, Venta, DetalleVenta, ServicioTecnico, InsumoServicio, PagoServicio,
    CajaInicio, EgresoCaja, IngresoCaja, MovimientoInventario
)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT serializer that validates user is active before issuing token.
    """
    def validate(self, attrs):
        data = super().validate(attrs)
        
        # Verificar que el usuario esté activo
        if not self.user.activo:
            raise serializers.ValidationError(
                {'detail': 'Esta cuenta ha sido desactivada. Contacte al administrador.'}
            )

        # Verificar que la sucursal asignada esté activa (excepto Super Admin)
        if (
            self.user.id_rol.numero_rol != 1
            and self.user.id_sucursal is not None
            and not self.user.id_sucursal.activo
        ):
            raise serializers.ValidationError(
                {'detail': 'La sucursal asignada a esta cuenta se encuentra desactivada.'}
            )
        
        return data

class RolSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rol
        fields = '__all__'

class SucursalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sucursal
        fields = '__all__'

class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = '__all__'

class UsuarioSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    numero_rol = serializers.IntegerField(source='id_rol.numero_rol', read_only=True)

    class Meta:
        model = Usuario
        fields = ['id_usuario', 'nombre_apellido', 'correo_electronico', 'password',
                  'id_rol', 'numero_rol', 'id_sucursal', 'activo', 'created_at', 'updated_at']

    def validate(self, attrs):
        password = attrs.get('password', '')
        if self.instance is None and not str(password).strip():
            raise serializers.ValidationError({'password': 'La contraseña es obligatoria para crear un usuario.'})
        if password and len(str(password)) < 4:
            raise serializers.ValidationError({'password': 'La contraseña debe tener al menos 4 caracteres.'})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        instance = self.Meta.model(**validated_data)
        if password:
            instance.set_password(password)
        instance.save()
        return instance

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password and str(password).strip():
            instance.set_password(password)
        instance.save()
        return instance


class CajaInicioSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = CajaInicio
        fields = [
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_jornada',
            'hora_apertura',
            'monto_inicial',
            'monto_inicial_qr',
            'monto_inicial_transferencia',
            'observaciones',
            'estado',
            'fecha_cierre',
            'monto_cierre',
            'ventas_efectivo',
            'ventas_qr',
            'servicios_efectivo',
            'servicios_qr',
            'egresos_efectivo',
            'egresos_qr',
            'ingresos_efectivo',
            'ingresos_qr',
            'monto_esperado',
            'diferencia',
        ]
        read_only_fields = [
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'hora_apertura',
            'estado',
            'fecha_cierre',
            'ventas_efectivo',
            'ventas_qr',
            'servicios_efectivo',
            'servicios_qr',
            'egresos_efectivo',
            'egresos_qr',
            'ingresos_efectivo',
            'ingresos_qr',
            'monto_esperado',
            'diferencia',
        ]

    def validate_monto_inicial(self, value):
        if value < 0:
            raise serializers.ValidationError('El monto inicial en efectivo no puede ser negativo.')
        return value

    def validate_monto_inicial_qr(self, value):
        if value < 0:
            raise serializers.ValidationError('El saldo inicial en Banca Móvil / QR no puede ser negativo.')
        return value

    def validate_monto_inicial_transferencia(self, value):
        if value < 0:
            raise serializers.ValidationError('El saldo inicial en Transferencia / Banco no puede ser negativo.')
        return value


class EgresoCajaSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = EgresoCaja
        fields = [
            'id_egreso',
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_egreso',
            'concepto',
            'categoria',
            'monto',
            'metodo_pago',
            'numero_comprobante',
            'nota',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]
        read_only_fields = [
            'id_egreso',
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'fecha_egreso',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]

    def validate_monto(self, value):
        if value <= 0:
            raise serializers.ValidationError('El monto del egreso debe ser mayor a 0.')
        return value

    def validate_nota(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('La nota justificativa del egreso es obligatoria.')
        return str(value).strip()


class IngresoCajaSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = IngresoCaja
        fields = [
            'id_ingreso',
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_ingreso',
            'concepto',
            'categoria',
            'monto',
            'metodo_pago',
            'numero_comprobante',
            'nota',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]
        read_only_fields = [
            'id_ingreso',
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'fecha_ingreso',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]

    def validate_monto(self, value):
        if value <= 0:
            raise serializers.ValidationError('El monto del ingreso debe ser mayor a 0.')
        return value

    def validate_nota(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('La nota justificativa del ingreso es obligatoria.')
        return str(value).strip()


class MovimientoInventarioSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='id_producto.nombre_producto', read_only=True)
    codigo_barras = serializers.CharField(source='id_producto.codigo_barras', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    nombre_sucursal_destino = serializers.CharField(source='id_sucursal_destino.nombre', read_only=True)
    nombre_almacen = serializers.CharField(source='id_almacen.nombre', read_only=True)
    nombre_almacen_destino = serializers.CharField(source='id_almacen_destino.nombre', read_only=True)
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)

    class Meta:
        model = MovimientoInventario
        fields = [
            'id_movimiento',
            'id_producto',
            'nombre_producto',
            'codigo_barras',
            'id_sucursal',
            'nombre_sucursal',
            'id_sucursal_destino',
            'nombre_sucursal_destino',
            'id_almacen',
            'nombre_almacen',
            'id_almacen_destino',
            'nombre_almacen_destino',
            'id_usuario',
            'nombre_usuario',
            'tipo_movimiento',
            'cantidad',
            'stock_anterior',
            'stock_nuevo',
            'motivo',
            'referencia',
            'fecha_movimiento',
        ]
        read_only_fields = fields


class AlmacenSerializer(serializers.ModelSerializer):
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = Almacen
        fields = [
            'id_almacen',
            'nombre',
            'ubicacion',
            'id_sucursal',
            'nombre_sucursal',
            'es_principal',
            'activo',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id_almacen', 'nombre_sucursal', 'created_at', 'updated_at']

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password is not None:
            instance.set_password(password)
        instance.save()
        return instance


class CajaInicioSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = CajaInicio
        fields = [
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_jornada',
            'hora_apertura',
            'monto_inicial',
            'monto_inicial_qr',
            'monto_inicial_transferencia',
            'observaciones',
            'estado',
            'fecha_cierre',
            'monto_cierre',
            'ventas_efectivo',
            'ventas_qr',
            'servicios_efectivo',
            'servicios_qr',
            'egresos_efectivo',
            'egresos_qr',
            'ingresos_efectivo',
            'ingresos_qr',
            'monto_esperado',
            'diferencia',
        ]
        read_only_fields = [
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'hora_apertura',
            'estado',
            'fecha_cierre',
            'ventas_efectivo',
            'ventas_qr',
            'servicios_efectivo',
            'servicios_qr',
            'egresos_efectivo',
            'egresos_qr',
            'ingresos_efectivo',
            'ingresos_qr',
            'monto_esperado',
            'diferencia',
        ]

    def validate_monto_inicial(self, value):
        if value < 0:
            raise serializers.ValidationError('El monto inicial en efectivo no puede ser negativo.')
        return value

    def validate_monto_inicial_qr(self, value):
        if value < 0:
            raise serializers.ValidationError('El saldo inicial en Banca Móvil / QR no puede ser negativo.')
        return value

    def validate_monto_inicial_transferencia(self, value):
        if value < 0:
            raise serializers.ValidationError('El saldo inicial en Transferencia / Banco no puede ser negativo.')
        return value


class EgresoCajaSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = EgresoCaja
        fields = [
            'id_egreso',
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_egreso',
            'concepto',
            'categoria',
            'monto',
            'metodo_pago',
            'numero_comprobante',
            'nota',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]
        read_only_fields = [
            'id_egreso',
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'fecha_egreso',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]

    def validate_monto(self, value):
        if value <= 0:
            raise serializers.ValidationError('El monto del egreso debe ser mayor a 0.')
        return value

    def validate_nota(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('La nota justificativa del egreso es obligatoria.')
        return str(value).strip()


class IngresoCajaSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = IngresoCaja
        fields = [
            'id_ingreso',
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_ingreso',
            'concepto',
            'categoria',
            'monto',
            'metodo_pago',
            'numero_comprobante',
            'nota',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]
        read_only_fields = [
            'id_ingreso',
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'fecha_ingreso',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]

    def validate_monto(self, value):
        if value <= 0:
            raise serializers.ValidationError('El monto del ingreso debe ser mayor a 0.')
        return value

    def validate_nota(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('La nota justificativa del ingreso es obligatoria.')
        return str(value).strip()


class MovimientoInventarioSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='id_producto.nombre_producto', read_only=True)
    codigo_barras = serializers.CharField(source='id_producto.codigo_barras', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    nombre_sucursal_destino = serializers.CharField(source='id_sucursal_destino.nombre', read_only=True)
    nombre_almacen = serializers.CharField(source='id_almacen.nombre', read_only=True)
    nombre_almacen_destino = serializers.CharField(source='id_almacen_destino.nombre', read_only=True)
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)

    class Meta:
        model = MovimientoInventario
        fields = [
            'id_movimiento',
            'id_producto',
            'nombre_producto',
            'codigo_barras',
            'id_sucursal',
            'nombre_sucursal',
            'id_sucursal_destino',
            'nombre_sucursal_destino',
            'id_almacen',
            'nombre_almacen',
            'id_almacen_destino',
            'nombre_almacen_destino',
            'id_usuario',
            'nombre_usuario',
            'tipo_movimiento',
            'cantidad',
            'stock_anterior',
            'stock_nuevo',
            'motivo',
            'referencia',
            'fecha_movimiento',
        ]
        read_only_fields = fields


class AlmacenSerializer(serializers.ModelSerializer):
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = Almacen
        fields = [
            'id_almacen',
            'nombre',
            'ubicacion',
            'id_sucursal',
            'nombre_sucursal',
            'es_principal',
            'activo',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id_almacen', 'nombre_sucursal', 'created_at', 'updated_at']

class ClienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cliente
        fields = '__all__'

class ProductoSerializer(serializers.ModelSerializer):
    nombre_categoria = serializers.CharField(source='id_categoria.nombre_categoria', read_only=True)
    activo = serializers.BooleanField(default=True, required=False)
    eliminar_foto = serializers.BooleanField(write_only=True, required=False, default=False)
    stock_sucursal = serializers.SerializerMethodField()
    cantidad = serializers.IntegerField(write_only=True, required=False, min_value=0)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(), write_only=True, required=False
    )
    id_almacen = serializers.PrimaryKeyRelatedField(
        queryset=Almacen.objects.all(), write_only=True, required=False, allow_null=True
    )
    
    # FIX: Convertir cadenas vacías a None para evitar error de unicidad en DB
    def validate_codigo_barras(self, value):
        return value if value else None

    def _resolve_target_sucursal(self, provided_sucursal=None):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not getattr(user, 'is_authenticated', False):
            return provided_sucursal
        if user.id_rol.numero_rol == 1:
            return provided_sucursal or self.context.get('sucursal') or user.id_sucursal
        return user.id_sucursal

    def _resolve_target_almacen(self, sucursal, provided_almacen=None):
        if provided_almacen is not None:
            return provided_almacen
        almacen = Almacen.objects.filter(id_sucursal=sucursal, activo=True, es_principal=True).first()
        if not almacen:
            almacen = Almacen.objects.filter(id_sucursal=sucursal, activo=True).first()
        if not almacen and sucursal is not None:
            almacen, _ = Almacen.objects.get_or_create(
                nombre='Almacén Principal',
                id_sucursal=sucursal,
                defaults={'ubicacion': sucursal.direccion or 'Sucursal', 'es_principal': True, 'activo': True},
            )
        return almacen

    def get_stock_sucursal(self, obj):
        if hasattr(obj, 'stock_sucursal') and obj.stock_sucursal is not None:
            return int(obj.stock_sucursal)
        almacen = self.context.get('almacen')
        if almacen is not None:
            inv = Inventario.objects.filter(id_producto=obj, id_almacen=almacen).first()
            return inv.cantidad if inv else 0
        sucursal = self._resolve_target_sucursal()
        if not sucursal:
            return 0
        from django.db.models import Sum
        total = Inventario.objects.filter(id_producto=obj, id_sucursal=sucursal).aggregate(s=Sum('cantidad'))['s']
        return int(total or 0)

    def create(self, validated_data):
        validated_data.pop('eliminar_foto', None)
        cantidad = validated_data.pop('cantidad', 0)
        provided_sucursal = validated_data.pop('id_sucursal', None)
        provided_almacen = validated_data.pop('id_almacen', None)
        sucursal = provided_almacen.id_sucursal if provided_almacen else self._resolve_target_sucursal(provided_sucursal)

        with transaction.atomic():
            producto = super().create(validated_data)
            if sucursal is not None and not producto.stock_ilimitado:
                almacen = self._resolve_target_almacen(sucursal, provided_almacen)
                if almacen is not None:
                    Inventario.objects.update_or_create(
                        id_producto=producto,
                        id_almacen=almacen,
                        defaults={
                            'id_sucursal': sucursal,
                            'cantidad': cantidad if cantidad is not None else 0,
                        },
                    )
        return producto

    def update(self, instance, validated_data):
        eliminar_foto = validated_data.pop('eliminar_foto', False)
        cantidad = validated_data.pop('cantidad', None)
        provided_sucursal = validated_data.pop('id_sucursal', None)
        provided_almacen = validated_data.pop('id_almacen', None)
        nueva_foto = validated_data.get('foto_producto', None)

        if eliminar_foto and not nueva_foto:
            if instance.foto_producto:
                instance.foto_producto.delete(save=False)
            instance.foto_producto = None

        with transaction.atomic():
            producto = super().update(instance, validated_data)
            if cantidad is not None and not producto.stock_ilimitado:
                sucursal = provided_almacen.id_sucursal if provided_almacen else self._resolve_target_sucursal(provided_sucursal)
                if sucursal is not None:
                    almacen = self._resolve_target_almacen(sucursal, provided_almacen)
                    if almacen is not None:
                        Inventario.objects.update_or_create(
                            id_producto=producto,
                            id_almacen=almacen,
                            defaults={
                                'id_sucursal': sucursal,
                                'cantidad': cantidad,
                            },
                        )
        return producto

    class Meta:
        model = Producto
        # precio_compra agregado. 'precio' es el Precio de Venta.
        fields = ['id_producto', 'nombre_producto', 'descripcion', 'codigo_barras', 
                  'id_categoria', 'nombre_categoria', 'precio', 'precio_compra',
                  'foto_producto', 'eliminar_foto', 'stock_ilimitado', 'stock_sucursal', 'cantidad', 'id_sucursal', 'id_almacen', 'activo']

class InventarioSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='id_producto.nombre_producto', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    nombre_almacen = serializers.CharField(source='id_almacen.nombre', read_only=True)

    class Meta:
        model = Inventario
        fields = ['id_inventario', 'id_producto', 'nombre_producto', 'id_sucursal', 'nombre_sucursal', 'id_almacen', 'nombre_almacen', 'cantidad']

class VentaSerializer(serializers.ModelSerializer):
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(), required=False
    )
    nombre_cliente = serializers.CharField(source='id_cliente.nombre_apellido', read_only=True)
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    direccion_sucursal = serializers.CharField(source='id_sucursal.direccion', read_only=True)
    cel1_sucursal = serializers.CharField(source='id_sucursal.numero_cel1', read_only=True)
    cel2_sucursal = serializers.CharField(source='id_sucursal.numero_cel2', read_only=True)
    
    class Meta:
        model = Venta
        fields = ['id_venta', 'numero_boleta', 'id_cliente', 'nombre_cliente',
                  'id_usuario', 'nombre_usuario', 'id_sucursal', 'nombre_sucursal', 
                  'direccion_sucursal', 'cel1_sucursal', 'cel2_sucursal',
                  'fecha_venta', 'total_venta', 'tipo_pago', 'monto_efectivo', 'monto_qr',
                  'estado', 'motivo_anulacion', 'fecha_anulacion']
        read_only_fields = ['numero_boleta', 'id_usuario',
                           'estado', 'motivo_anulacion', 'fecha_anulacion']

class DetalleVentaSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='id_producto.nombre_producto', read_only=True)
    
    class Meta:
        model = DetalleVenta
        fields = ['id_detalle_venta', 'id_venta', 'id_producto', 'nombre_producto', 
                  'cantidad', 'precio_venta', 'costo_unitario']
        read_only_fields = ['costo_unitario']

class InsumoServicioSerializer(serializers.ModelSerializer):
    class Meta:
        model = InsumoServicio
        fields = ['id_insumo', 'nombre', 'costo']


class PagoServicioSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)

    class Meta:
        model = PagoServicio
        fields = [
            'id_pago', 'concepto', 'monto', 'tipo_pago',
            'monto_efectivo', 'monto_qr', 'fecha_pago', 'estado', 'nombre_usuario',
        ]


class ServicioTecnicoSerializer(serializers.ModelSerializer):
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(), required=False
    )
    # Campos enriquecidos (read-only)
    nombre_cliente = serializers.CharField(source='id_cliente.nombre_apellido', read_only=True)
    celular_cliente = serializers.CharField(source='id_cliente.celular', read_only=True)
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    direccion_sucursal = serializers.CharField(source='id_sucursal.direccion', read_only=True)
    cel1_sucursal = serializers.CharField(source='id_sucursal.numero_cel1', read_only=True)
    cel2_sucursal = serializers.CharField(source='id_sucursal.numero_cel2', read_only=True)
    nombre_categoria = serializers.CharField(source='id_categoria.nombre_categoria', read_only=True)
    nombre_tecnico_asignado = serializers.CharField(source='id_tecnico_asignado.nombre_apellido', read_only=True)
    insumos = InsumoServicioSerializer(many=True, read_only=True)
    pagos = PagoServicioSerializer(many=True, read_only=True)
    insumos_json = serializers.CharField(write_only=True, required=False, allow_blank=True)
    utilidad = serializers.SerializerMethodField()

    def get_utilidad(self, obj):
        cobrar = float(obj.costo_estimado or 0)
        repuesto = float(obj.costo_repuesto or 0)
        return round(cobrar - repuesto, 2)

    def validate_costo_repuesto(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError('El costo del repuesto no puede ser negativo.')
        return value

    def _parse_insumos(self, insumos_raw):
        if insumos_raw is None or str(insumos_raw).strip() == '':
            return []
        try:
            parsed = json.loads(insumos_raw) if isinstance(insumos_raw, str) else insumos_raw
        except (TypeError, ValueError):
            raise serializers.ValidationError({'insumos_json': 'Formato JSON inválido para insumos.'})
        if not isinstance(parsed, list):
            raise serializers.ValidationError({'insumos_json': 'Los insumos deben enviarse como una lista.'})

        cleaned = []
        for idx, item in enumerate(parsed, start=1):
            if not isinstance(item, dict):
                raise serializers.ValidationError({'insumos_json': f'Insumo #{idx} inválido.'})
            nombre = str(item.get('nombre') or '').strip()
            if not nombre:
                raise serializers.ValidationError({'insumos_json': f'El nombre del insumo #{idx} es obligatorio.'})
            try:
                costo_dec = Decimal(str(item.get('costo', 0)))
            except (InvalidOperation, TypeError, ValueError):
                raise serializers.ValidationError({'insumos_json': f'Costo inválido en insumo "{nombre}".'})
            if costo_dec < 0:
                raise serializers.ValidationError({'insumos_json': f'El costo de "{nombre}" no puede ser negativo.'})
            cleaned.append({'nombre': nombre[:150], 'costo': costo_dec})
        return cleaned

    def _sync_insumos(self, instance, insumos_list):
        instance.insumos.all().delete()
        total = Decimal('0')
        for item in insumos_list:
            InsumoServicio.objects.create(
                id_servicio=instance,
                nombre=item['nombre'],
                costo=item['costo'],
            )
            total += item['costo']
        instance.costo_repuesto = total
        instance.save(update_fields=['costo_repuesto'])

    def create(self, validated_data):
        has_insumos = 'insumos_json' in validated_data
        insumos_raw = validated_data.pop('insumos_json', None)
        insumos_list = self._parse_insumos(insumos_raw) if has_insumos else []
        with transaction.atomic():
            instance = super().create(validated_data)
            if has_insumos:
                self._sync_insumos(instance, insumos_list)
        return instance

    def update(self, instance, validated_data):
        has_insumos = 'insumos_json' in validated_data
        insumos_raw = validated_data.pop('insumos_json', None)
        insumos_list = self._parse_insumos(insumos_raw) if has_insumos else None
        with transaction.atomic():
            instance = super().update(instance, validated_data)
            if has_insumos and insumos_list is not None:
                self._sync_insumos(instance, insumos_list)
        return instance
    
    class Meta:
        model = ServicioTecnico
        fields = [
            'id_servicio', 'numero_servicio', 
            'id_cliente', 'nombre_cliente', 'celular_cliente',
            'id_usuario', 'nombre_usuario',
            'id_sucursal', 'nombre_sucursal', 'direccion_sucursal', 'cel1_sucursal', 'cel2_sucursal',
            'id_categoria', 'nombre_categoria',
            'marca_dispositivo', 'modelo_dispositivo',
            'descripcion_problema', 'costo_estimado', 'costo_repuesto', 'utilidad',
            'insumos', 'insumos_json', 'pagos', 'adelanto', 'saldo',
            'tipo_pago', 'monto_efectivo', 'monto_qr',
            'estado', 'fecha_inicio', 'fecha_entrega',
            'id_tecnico_asignado', 'nombre_tecnico_asignado',
            'foto_1', 'foto_2', 'foto_3',
            'motivo_anulacion', 'fecha_anulacion',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['numero_servicio', 'id_usuario', 'fecha_entrega', 'fecha_anulacion', 'created_at', 'updated_at', 'saldo', 'utilidad', 'insumos', 'pagos']

class UserProfileSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    confirm_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    
    # Campos extra de información (solo lectura)
    nombre_rol = serializers.CharField(source='id_rol.nombre_rol', read_only=True)
    numero_rol = serializers.IntegerField(source='id_rol.numero_rol', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)

    class Meta:
        model = Usuario
        fields = [
            'id_usuario', 'nombre_apellido', 'correo_electronico', 'password', 'confirm_password',
            'id_rol', 'nombre_rol', 'numero_rol', 
            'id_sucursal', 'nombre_sucursal'
        ]
        read_only_fields = ['id_usuario', 'nombre_rol', 'numero_rol', 'nombre_sucursal', 'id_rol', 'id_sucursal']

    def validate(self, data):
        password = data.get('password', '').strip()
        confirm_password = data.get('confirm_password', '').strip()
        
        # Si se proporcionó contraseña, validar que coincidan
        if password or confirm_password:
            if password != confirm_password:
                raise serializers.ValidationError({"password": "Las contraseñas no coinciden."})
            if len(password) < 4:
                raise serializers.ValidationError({"password": "La contraseña debe tener al menos 4 caracteres."})
        
        return data

    def update(self, instance, validated_data):
        # Remover confirm_password ya que no es campo del modelo
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Actualizar campos básicos
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Si se proporcionó contraseña, hashearla
        if password and password.strip():
            instance.set_password(password)

        instance.save()
        return instance


class CajaInicioSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = CajaInicio
        fields = [
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_jornada',
            'hora_apertura',
            'monto_inicial',
            'monto_inicial_qr',
            'monto_inicial_transferencia',
            'observaciones',
            'estado',
            'fecha_cierre',
            'monto_cierre',
            'ventas_efectivo',
            'ventas_qr',
            'servicios_efectivo',
            'servicios_qr',
            'egresos_efectivo',
            'egresos_qr',
            'ingresos_efectivo',
            'ingresos_qr',
            'monto_esperado',
            'diferencia',
        ]
        read_only_fields = [
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'hora_apertura',
            'estado',
            'fecha_cierre',
            'ventas_efectivo',
            'ventas_qr',
            'servicios_efectivo',
            'servicios_qr',
            'egresos_efectivo',
            'egresos_qr',
            'ingresos_efectivo',
            'ingresos_qr',
            'monto_esperado',
            'diferencia',
        ]

    def validate_monto_inicial(self, value):
        if value < 0:
            raise serializers.ValidationError('El monto inicial en efectivo no puede ser negativo.')
        return value

    def validate_monto_inicial_qr(self, value):
        if value < 0:
            raise serializers.ValidationError('El saldo inicial en Banca Móvil / QR no puede ser negativo.')
        return value

    def validate_monto_inicial_transferencia(self, value):
        if value < 0:
            raise serializers.ValidationError('El saldo inicial en Transferencia / Banco no puede ser negativo.')
        return value


class EgresoCajaSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = EgresoCaja
        fields = [
            'id_egreso',
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_egreso',
            'concepto',
            'categoria',
            'monto',
            'metodo_pago',
            'numero_comprobante',
            'nota',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]
        read_only_fields = [
            'id_egreso',
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'fecha_egreso',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]

    def validate_monto(self, value):
        if value <= 0:
            raise serializers.ValidationError('El monto del egreso debe ser mayor a 0.')
        return value

    def validate_nota(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('La nota justificativa del egreso es obligatoria.')
        return str(value).strip()


class IngresoCajaSerializer(serializers.ModelSerializer):
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = IngresoCaja
        fields = [
            'id_ingreso',
            'id_caja',
            'id_sucursal',
            'nombre_sucursal',
            'id_usuario',
            'nombre_usuario',
            'fecha_ingreso',
            'concepto',
            'categoria',
            'monto',
            'metodo_pago',
            'numero_comprobante',
            'nota',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]
        read_only_fields = [
            'id_ingreso',
            'id_caja',
            'id_usuario',
            'nombre_usuario',
            'nombre_sucursal',
            'fecha_ingreso',
            'estado',
            'motivo_anulacion',
            'fecha_anulacion',
        ]

    def validate_monto(self, value):
        if value <= 0:
            raise serializers.ValidationError('El monto del ingreso debe ser mayor a 0.')
        return value

    def validate_nota(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('La nota justificativa del ingreso es obligatoria.')
        return str(value).strip()


class MovimientoInventarioSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='id_producto.nombre_producto', read_only=True)
    codigo_barras = serializers.CharField(source='id_producto.codigo_barras', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    nombre_sucursal_destino = serializers.CharField(source='id_sucursal_destino.nombre', read_only=True)
    nombre_almacen = serializers.CharField(source='id_almacen.nombre', read_only=True)
    nombre_almacen_destino = serializers.CharField(source='id_almacen_destino.nombre', read_only=True)
    nombre_usuario = serializers.CharField(source='id_usuario.nombre_apellido', read_only=True)

    class Meta:
        model = MovimientoInventario
        fields = [
            'id_movimiento',
            'id_producto',
            'nombre_producto',
            'codigo_barras',
            'id_sucursal',
            'nombre_sucursal',
            'id_sucursal_destino',
            'nombre_sucursal_destino',
            'id_almacen',
            'nombre_almacen',
            'id_almacen_destino',
            'nombre_almacen_destino',
            'id_usuario',
            'nombre_usuario',
            'tipo_movimiento',
            'cantidad',
            'stock_anterior',
            'stock_nuevo',
            'motivo',
            'referencia',
            'fecha_movimiento',
        ]
        read_only_fields = fields


class AlmacenSerializer(serializers.ModelSerializer):
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)
    id_sucursal = serializers.PrimaryKeyRelatedField(
        queryset=Sucursal.objects.all(),
        required=False,
    )

    class Meta:
        model = Almacen
        fields = [
            'id_almacen',
            'nombre',
            'ubicacion',
            'id_sucursal',
            'nombre_sucursal',
            'es_principal',
            'activo',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id_almacen', 'nombre_sucursal', 'created_at', 'updated_at']

