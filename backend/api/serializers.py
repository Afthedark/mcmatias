from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import (
    Rol, Sucursal, Categoria, Usuario, Cliente, Producto, 
    Inventario, Venta, DetalleVenta, ServicioTecnico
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
    password = serializers.CharField(write_only=True)
    numero_rol = serializers.IntegerField(source='id_rol.numero_rol', read_only=True)

    class Meta:
        model = Usuario
        fields = ['id_usuario', 'nombre_apellido', 'correo_electronico', 'password',
                  'id_rol', 'numero_rol', 'id_sucursal', 'activo', 'created_at', 'updated_at']

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        instance = self.Meta.model(**validated_data)
        if password is not None:
            instance.set_password(password)
        instance.save()
        return instance

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password is not None:
            instance.set_password(password)
        instance.save()
        return instance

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

    def get_stock_sucursal(self, obj):
        if hasattr(obj, 'stock_sucursal') and obj.stock_sucursal is not None:
            return int(obj.stock_sucursal)
        sucursal = self._resolve_target_sucursal()
        if not sucursal:
            return 0
        inv = Inventario.objects.filter(id_producto=obj, id_sucursal=sucursal).first()
        return inv.cantidad if inv else 0

    def create(self, validated_data):
        validated_data.pop('eliminar_foto', None)
        cantidad = validated_data.pop('cantidad', 0)
        provided_sucursal = validated_data.pop('id_sucursal', None)
        sucursal = self._resolve_target_sucursal(provided_sucursal)

        with transaction.atomic():
            producto = super().create(validated_data)
            if sucursal is not None and not producto.stock_ilimitado:
                Inventario.objects.update_or_create(
                    id_producto=producto,
                    id_sucursal=sucursal,
                    defaults={'cantidad': cantidad if cantidad is not None else 0},
                )
        return producto

    def update(self, instance, validated_data):
        eliminar_foto = validated_data.pop('eliminar_foto', False)
        cantidad = validated_data.pop('cantidad', None)
        provided_sucursal = validated_data.pop('id_sucursal', None)
        nueva_foto = validated_data.get('foto_producto', None)

        if eliminar_foto and not nueva_foto:
            if instance.foto_producto:
                instance.foto_producto.delete(save=False)
            instance.foto_producto = None

        with transaction.atomic():
            producto = super().update(instance, validated_data)
            if cantidad is not None and not producto.stock_ilimitado:
                sucursal = self._resolve_target_sucursal(provided_sucursal)
                if sucursal is not None:
                    Inventario.objects.update_or_create(
                        id_producto=producto,
                        id_sucursal=sucursal,
                        defaults={'cantidad': cantidad},
                    )
        return producto

    class Meta:
        model = Producto
        # precio_compra agregado. 'precio' es el Precio de Venta.
        fields = ['id_producto', 'nombre_producto', 'descripcion', 'codigo_barras', 
                  'id_categoria', 'nombre_categoria', 'precio', 'precio_compra',
                  'foto_producto', 'eliminar_foto', 'stock_ilimitado', 'stock_sucursal', 'cantidad', 'id_sucursal', 'activo']

class InventarioSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='id_producto.nombre_producto', read_only=True)
    nombre_sucursal = serializers.CharField(source='id_sucursal.nombre', read_only=True)

    class Meta:
        model = Inventario
        fields = ['id_inventario', 'id_producto', 'nombre_producto', 'id_sucursal', 'nombre_sucursal', 'cantidad']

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
    
    class Meta:
        model = ServicioTecnico
        fields = [
            'id_servicio', 'numero_servicio', 
            'id_cliente', 'nombre_cliente', 'celular_cliente',
            'id_usuario', 'nombre_usuario',
            'id_sucursal', 'nombre_sucursal', 'direccion_sucursal', 'cel1_sucursal', 'cel2_sucursal',
            'id_categoria', 'nombre_categoria',
            'marca_dispositivo', 'modelo_dispositivo',
            'descripcion_problema', 'costo_estimado', 'adelanto', 'saldo',
            'tipo_pago', 'monto_efectivo', 'monto_qr',
            'estado', 'fecha_inicio', 'fecha_entrega',
            'id_tecnico_asignado', 'nombre_tecnico_asignado',
            'foto_1', 'foto_2', 'foto_3',
            'motivo_anulacion', 'fecha_anulacion',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['numero_servicio', 'id_usuario', 'fecha_entrega', 'fecha_anulacion', 'created_at', 'updated_at', 'saldo']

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

