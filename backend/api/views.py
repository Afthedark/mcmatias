from rest_framework import viewsets, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework import filters
from rest_framework.decorators import action
from django.db import transaction
from django.db.models import IntegerField, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from .models import (
    Rol, Sucursal, Categoria, Usuario, Cliente, Producto, 
    Inventario, Venta, DetalleVenta, ServicioTecnico
)
from .serializers import (
    RolSerializer, SucursalSerializer, CategoriaSerializer, 
    UsuarioSerializer, ClienteSerializer, ProductoSerializer, 
    InventarioSerializer, VentaSerializer, DetalleVentaSerializer, 
    ServicioTecnicoSerializer, UserProfileSerializer
)

class RolViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Roles fijos del sistema (solo lectura).
    """
    queryset = Rol.objects.all().order_by('pk')
    serializer_class = RolSerializer

class SucursalViewSet(viewsets.ModelViewSet):
    """
    🔒 AISLADO: Cada usuario solo ve su sucursal asignada
    Super Admin (1) ve todas las sucursales
    Implementa búsqueda server-side y soft delete (desactivar/reactivar)
    """
    queryset = Sucursal.objects.all().order_by('pk')
    serializer_class = SucursalSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre', 'direccion', 'numero_cel1', 'numero_cel2']
    
    def get_queryset(self):
        user = self.request.user
        # Super Admin ve todo
        if user.id_rol.numero_rol == 1:
            return Sucursal.objects.all().order_by('pk')
        # Otros solo ven su sucursal
        return Sucursal.objects.filter(pk=user.id_sucursal.pk).order_by('pk')

    def destroy(self, request, *args, **kwargs):
        """Soft delete: desactiva la sucursal en lugar de eliminarla físicamente."""
        sucursal = self.get_object()
        sucursal.activo = False
        sucursal.save()
        return Response(
            {'message': f'Sucursal "{sucursal.nombre}" desactivada correctamente'},
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['patch'])
    def reactivar(self, request, pk=None):
        """Reactiva una sucursal inactiva."""
        sucursal = self.get_object()
        if sucursal.activo:
            return Response(
                {'error': 'La sucursal ya está activa'},
                status=status.HTTP_400_BAD_REQUEST
            )
        sucursal.activo = True
        sucursal.save()
        return Response(
            {'message': f'Sucursal "{sucursal.nombre}" reactivada correctamente'},
            status=status.HTTP_200_OK
        )

class CategoriaViewSet(viewsets.ModelViewSet):
    """
    🌍 GLOBAL: Todas las sucursales comparten las mismas categorías
    """
    queryset = Categoria.objects.all().order_by('pk')
    serializer_class = CategoriaSerializer
    # Búsqueda por nombre y tipo
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre_categoria', 'tipo']
    
    def get_queryset(self):
        """
        Filtra categorías activas por defecto.
        - ?tipo=producto o ?tipo=servicio: filtra por tipo
        - ?incluir_inactivas=true: incluye categorías inactivas
        """
        queryset = super().get_queryset()
        
        # Filtrar solo activas por defecto
        incluir_inactivas = self.request.query_params.get('incluir_inactivas', 'false').lower() == 'true'
        if not incluir_inactivas:
            queryset = queryset.filter(activo=True)
        
        # Filtrar por tipo (producto/servicio)
        tipo = self.request.query_params.get('tipo', None)
        if tipo:
            queryset = queryset.filter(tipo=tipo)
        
        return queryset
    
    def destroy(self, request, *args, **kwargs):
        """
        Soft delete: marca la categoría como inactiva sin validaciones.
        """
        categoria = self.get_object()
        
        # Soft delete directo
        categoria.activo = False
        categoria.save()
        
        return Response({'mensaje': 'Categoría desactivada correctamente'}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['patch'])
    def reactivar(self, request, pk=None):
        """
        Reactivar una categoría inactiva
        """
        categoria = self.get_object()
        
        if categoria.activo:
            return Response(
                {'error': 'La categoría ya está activa'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        categoria.activo = True
        categoria.save()
        
        return Response({'mensaje': 'Categoría reactivada correctamente'}, status=status.HTTP_200_OK)

class UsuarioViewSet(viewsets.ModelViewSet):
    """
    🔒 AISLADO: Cada usuario solo ve compañeros de su sucursal
    Super Admin (1) ve todos los usuarios
    Implementa soft delete (desactivar/reactivar)
    """
    queryset = Usuario.objects.all()  # Base queryset for DRF router
    serializer_class = UsuarioSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre_apellido', 'correo_electronico']
    
    def get_queryset(self):
        user = self.request.user
        # Parámetro para incluir inactivos
        incluir_inactivos = self.request.query_params.get('incluir_inactivos', 'false') == 'true'
        
        # Super Admin ve todo
        if user.id_rol.numero_rol == 1:
            queryset = Usuario.objects.all()
        else:
            # Otros solo ven usuarios de su sucursal
            queryset = Usuario.objects.filter(id_sucursal=user.id_sucursal)
        
        # Filtrar activos por defecto
        if not incluir_inactivos:
            queryset = queryset.filter(activo=True)
        
        return queryset.order_by('pk')
    
    def destroy(self, request, *args, **kwargs):
        """
        Soft delete: desactiva el usuario en lugar de eliminarlo.
        El usuario desactivado no podrá iniciar sesión.
        """
        usuario = self.get_object()
        
        # No permitir auto-desactivarse
        if usuario.id_usuario == request.user.id_usuario:
            return Response(
                {'error': 'No puedes desactivar tu propia cuenta'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        usuario.activo = False
        usuario.save()
        return Response({'message': 'Usuario desactivado correctamente'}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['patch'])
    def reactivar(self, request, pk=None):
        """
        Reactivar un usuario desactivado.
        PATCH /api/usuarios/{id}/reactivar/
        """
        # Buscar en todos los usuarios (incluyendo inactivos)
        try:
            usuario = Usuario.objects.get(pk=pk)
        except Usuario.DoesNotExist:
            return Response(
                {'error': 'Usuario no encontrado'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if usuario.activo:
            return Response(
                {'error': 'Este usuario ya está activo'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        usuario.activo = True
        usuario.save()
        return Response({'message': 'Usuario reactivado correctamente'})

class ClienteViewSet(viewsets.ModelViewSet):
    """
    🌍 GLOBAL: Todos los clientes son compartidos entre sucursales
    Implementa soft delete (borrado lógico)
    """
    queryset = Cliente.objects.all().order_by('pk')
    serializer_class = ClienteSerializer
    # Búsqueda por nombre, CI, celular y email
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre_apellido', 'cedula_identidad', 'celular', 'correo_electronico']
    
    def get_queryset(self):
        """
        Por defecto, solo muestra clientes activos.
        Usa ?incluir_inactivos=true para ver todos.
        """
        queryset = Cliente.objects.all().order_by('pk')
        
        # Filtrar solo activos por defecto
        incluir_inactivos = self.request.query_params.get('incluir_inactivos', 'false')
        if incluir_inactivos.lower() != 'true':
            queryset = queryset.filter(activo=True)
        
        return queryset
    
    def destroy(self, request, *args, **kwargs):
        """
        Sobrescribe DELETE para hacer soft delete (marcar como inactivo).
        """
        cliente = self.get_object()
        cliente.activo = False
        cliente.save()
        
        return Response(
            {'message': f'Cliente "{cliente.nombre_apellido}" marcado como inactivo'},
            status=status.HTTP_200_OK
        )
    
    @action(detail=True, methods=['patch'])
    def reactivar(self, request, pk=None):
        """
        Endpoint custom para reactivar un cliente inactivo.
        PATCH /api/clientes/{id}/reactivar/
        """
        cliente = self.get_object()
        
        if cliente.activo:
            return Response(
                {'message': 'El cliente ya está activo'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        cliente.activo = True
        cliente.save()
        
        return Response(
            {'message': f'Cliente "{cliente.nombre_apellido}" reactivado correctamente'},
            status=status.HTTP_200_OK
        )

class ProductoViewSet(viewsets.ModelViewSet):
    """
    🌍 GLOBAL: El catálogo de productos es compartido,
    pero el stock (stock_sucursal) se resuelve automáticamente por la sucursal del usuario
    (o ?id_sucursal= para Super Admin).
    """
    queryset = Producto.objects.all().order_by('pk')
    serializer_class = ProductoSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre_producto', 'codigo_barras', 'descripcion']

    def _get_effective_sucursal(self):
        user = getattr(self.request, 'user', None)
        if not user or not getattr(user, 'is_authenticated', False):
            return None
        if user.id_rol.numero_rol == 1:
            sucursal_param = self.request.query_params.get('id_sucursal') or self.request.data.get('id_sucursal')
            if sucursal_param:
                suc = Sucursal.objects.filter(pk=sucursal_param).first()
                if suc:
                    return suc
        return user.id_sucursal

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['sucursal'] = self._get_effective_sucursal()
        return context
    
    def get_queryset(self):
        """
        Filtra productos activos por defecto y anota stock_sucursal.
        - ?incluir_inactivos=true: incluye productos inactivos
        - ?solo_con_stock=true: devuelve solo productos con stock > 0 en la sucursal
        - ?id_sucursal=N: (solo Super Admin) consulta stock de una sucursal específica
        """
        queryset = super().get_queryset()
        
        incluir_inactivos = self.request.query_params.get('incluir_inactivas', self.request.query_params.get('incluir_inactivos', 'false')).lower() == 'true'
        if not incluir_inactivos:
            queryset = queryset.filter(activo=True)

        sucursal = self._get_effective_sucursal()
        if sucursal is not None:
            stock_subquery = Inventario.objects.filter(
                id_producto=OuterRef('pk'),
                id_sucursal=sucursal
            ).values('cantidad')[:1]
            queryset = queryset.annotate(
                stock_sucursal=Coalesce(
                    Subquery(stock_subquery, output_field=IntegerField()),
                    Value(0),
                    output_field=IntegerField(),
                )
            )
        else:
            queryset = queryset.annotate(
                stock_sucursal=Value(0, output_field=IntegerField())
            )

        solo_con_stock = self.request.query_params.get('solo_con_stock', 'false').lower() == 'true'
        if solo_con_stock:
            queryset = queryset.filter(Q(stock_ilimitado=True) | Q(stock_sucursal__gt=0))
        
        return queryset

    @action(detail=True, methods=['patch'])
    def ajustar_stock(self, request, pk=None):
        """
        Ajuste rápido de stock en la sucursal efectiva.
        PATCH /api/productos/{id}/ajustar_stock/
        Body: { "delta": 1 } o { "cantidad": 10 } (+ opcional "id_sucursal" para Super Admin)
        """
        producto = self.get_object()
        sucursal = self._get_effective_sucursal()
        if not sucursal:
            return Response(
                {'error': 'No se pudo determinar la sucursal del usuario.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        delta = request.data.get('delta', None)
        cantidad = request.data.get('cantidad', None)

        if delta is None and cantidad is None:
            return Response(
                {'error': 'Debe proporcionar "delta" o "cantidad".'},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            inv, _ = Inventario.objects.select_for_update().get_or_create(
                id_producto=producto,
                id_sucursal=sucursal,
                defaults={'cantidad': 0}
            )
            if cantidad is not None:
                try:
                    nueva_cantidad = int(cantidad)
                except (TypeError, ValueError):
                    return Response({'error': 'Cantidad inválida.'}, status=status.HTTP_400_BAD_REQUEST)
            else:
                try:
                    nueva_cantidad = inv.cantidad + int(delta)
                except (TypeError, ValueError):
                    return Response({'error': 'Delta inválido.'}, status=status.HTTP_400_BAD_REQUEST)

            if nueva_cantidad < 0:
                return Response(
                    {'error': 'El stock no puede ser menor a 0.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            inv.cantidad = nueva_cantidad
            inv.save()

        return Response({
            'id_producto': producto.id_producto,
            'id_sucursal': sucursal.id_sucursal,
            'stock_sucursal': inv.cantidad,
        })
    
    def destroy(self, request, *args, **kwargs):
        """
        Soft delete con validación de inventario.
        Solo permite eliminar si el stock es 0 en TODAS las sucursales.
        Al eliminar: borra inventario físicamente + soft delete producto.
        """
        producto = self.get_object()
        
        # Verificar stock en todas las sucursales
        inventarios = Inventario.objects.filter(id_producto=producto)
        
        stock_total = sum([inv.cantidad for inv in inventarios])
        
        if stock_total > 0:
            # Construir detalles por sucursal
            detalles_por_sucursal = []
            for inv in inventarios:
                if inv.cantidad > 0:
                    detalles_por_sucursal.append({
                        'sucursal': inv.id_sucursal.nombre,
                        'stock': inv.cantidad
                    })
            
            return Response({
                'error': f'No se puede eliminar el producto "{producto.nombre_producto}"',
                'razon': 'El producto aún tiene stock en inventario',
                'stock_total': stock_total,
                'detalle_sucursales': detalles_por_sucursal,
                'sugerencia': 'Reduce el stock a 0 en todas las sucursales antes de eliminar'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Eliminar registros de inventario físicamente (stock ya es 0)
        inventarios.delete()
        
        # Eliminar imagen física si existe
        if producto.foto_producto:
            producto.foto_producto.delete(save=False)
            producto.foto_producto = None
        
        # Soft delete del producto
        producto.activo = False
        producto.save()
        
        return Response({
            'mensaje': 'Producto eliminado correctamente'
        }, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['patch'])
    def reactivar(self, request, pk=None):
        """
        Reactivar un producto inactivo.
        PATCH /api/productos/{id}/reactivar/
        """
        producto = self.get_object()
        
        if producto.activo:
            return Response(
                {'error': 'El producto ya está activo'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        producto.activo = True
        producto.save()
        
        return Response({
            'mensaje': 'Producto reactivado correctamente'
        }, status=status.HTTP_200_OK)

class InventarioViewSet(viewsets.ModelViewSet):
    """
    🔒 AISLADO: Cada sucursal solo ve su propio inventario
    Super Admin (1) ve todo el inventario
    """
    queryset = Inventario.objects.all()  # Base queryset for DRF router
    serializer_class = InventarioSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['id_producto__nombre_producto', 'id_producto__codigo_barras']
    
    def get_queryset(self):
        user = self.request.user
        # Super Admin ve todo
        if user.id_rol.numero_rol == 1:
            return Inventario.objects.all().order_by('pk')
        # Otros solo ven inventario de su sucursal
        return Inventario.objects.filter(id_sucursal=user.id_sucursal).order_by('pk')
    
    def perform_create(self, serializer):
        """Auto-asignar sucursal si no es Super Admin"""
        user = self.request.user
        if user.id_rol.numero_rol == 1:
            # Super Admin puede especificar sucursal o usar la suya
            serializer.save()
        else:
            # Otros: forzar su sucursal
            serializer.save(id_sucursal=user.id_sucursal)

class VentaViewSet(viewsets.ModelViewSet):
    """
    🔒 AISLADO: Cada sucursal solo ve sus propias ventas
    Super Admin (1) ve todas las ventas
    """
    queryset = Venta.objects.all()  # Base queryset for DRF router
    serializer_class = VentaSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['numero_boleta', 'id_cliente__nombre_apellido', 'id_cliente__cedula_identidad']
    
    def get_queryset(self):
        user = self.request.user
        # Super Admin ve todo
        if user.id_rol.numero_rol == 1:
            return Venta.objects.all().order_by('-pk')
        # Otros solo ven ventas de su sucursal
        return Venta.objects.filter(id_sucursal=user.id_sucursal).order_by('-pk')
    
    def perform_create(self, serializer):
        """Auto-asignar sucursal, usuario y validar desglose de pago (Efectivo/QR/Mixto)"""
        from decimal import Decimal
        from rest_framework.exceptions import ValidationError

        user = self.request.user
        total = Decimal(str(serializer.validated_data.get('total_venta') or 0))
        tipo_pago = serializer.validated_data.get('tipo_pago') or 'Efectivo'
        monto_efectivo = Decimal(str(serializer.validated_data.get('monto_efectivo') or 0))
        monto_qr = Decimal(str(serializer.validated_data.get('monto_qr') or 0))

        if tipo_pago == 'Mixto':
            if monto_efectivo <= 0 or monto_qr <= 0:
                raise ValidationError({
                    'tipo_pago': 'En pago mixto, tanto Efectivo como QR deben ser mayores a 0.'
                })
            if abs((monto_efectivo + monto_qr) - total) > Decimal('0.01'):
                raise ValidationError({
                    'tipo_pago': f'La suma de Efectivo ({monto_efectivo}) + QR ({monto_qr}) debe coincidir con el total ({total}).'
                })
        elif tipo_pago == 'QR':
            monto_efectivo = Decimal('0')
            monto_qr = total
        else:
            monto_efectivo = total
            monto_qr = Decimal('0')

        if user.id_rol.numero_rol == 1:
            # Super Admin puede especificar sucursal; si no envía una, usar la suya
            sucursal = serializer.validated_data.get('id_sucursal') or user.id_sucursal
            serializer.save(
                id_sucursal=sucursal,
                id_usuario=user,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
        else:
            # Otros: forzar su sucursal y usuario
            serializer.save(
                id_sucursal=user.id_sucursal,
                id_usuario=user,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
    
    @action(detail=True, methods=['patch'])
    def anular(self, request, pk=None):
        """
        Anula una venta y restaura el inventario.
        PATCH /api/ventas/{id}/anular/
        Body: { "motivo_anulacion": "razón..." }
        """
        venta = self.get_object()
        
        # Validar que no esté ya anulada
        if venta.estado == 'Anulada':
            return Response(
                {'error': 'Esta venta ya fue anulada'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Obtener motivo
        motivo = request.data.get('motivo_anulacion', '')
        if not motivo:
            return Response(
                {'error': 'Debe proporcionar un motivo de anulación'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Restaurar inventario (omitir productos con stock ilimitado)
        detalles = DetalleVenta.objects.filter(id_venta=venta).select_related('id_producto')
        for detalle in detalles:
            if detalle.id_producto.stock_ilimitado:
                continue
            inventario = Inventario.objects.filter(
                id_producto=detalle.id_producto,
                id_sucursal=venta.id_sucursal
            ).first()
            if inventario:
                inventario.cantidad += detalle.cantidad
                inventario.save()
        
        # Anular venta
        venta.estado = 'Anulada'
        venta.motivo_anulacion = motivo
        venta.fecha_anulacion = timezone.now()
        venta.save()
        
        return Response(VentaSerializer(venta).data)

class DetalleVentaViewSet(viewsets.ModelViewSet):
    queryset = DetalleVenta.objects.all().order_by('pk')
    serializer_class = DetalleVentaSerializer
    
    def get_queryset(self):
        """Permite filtrar por id_venta: /api/detalle_ventas/?id_venta=1"""
        queryset = super().get_queryset()
        id_venta = self.request.query_params.get('id_venta', None)
        if id_venta:
            queryset = queryset.filter(id_venta=id_venta)
        return queryset
    
    def perform_create(self, serializer):
        """
        Al crear un detalle de venta:
        1. Obtiene la sucursal de la venta
        2. Valida que exista stock suficiente en esa sucursal
        3. Captura el costo del producto (snapshot)
        4. Descuenta del inventario automáticamente
        """
        # Obtener datos del request
        id_venta = serializer.validated_data.get('id_venta')
        id_producto = serializer.validated_data.get('id_producto')
        cantidad = serializer.validated_data.get('cantidad')

        # Capturar snapshot del costo
        costo_actual = id_producto.precio_compra or 0

        # Si el producto tiene stock ilimitado, guardar sin validar ni descontar inventario
        if id_producto.stock_ilimitado:
            serializer.save(costo_unitario=costo_actual)
            return
        
        # Obtener la sucursal de la venta
        sucursal = id_venta.id_sucursal
        
        # Buscar inventario de este producto en esta sucursal
        inventario = Inventario.objects.filter(
            id_producto=id_producto,
            id_sucursal=sucursal
        ).first()
        
        # Validar existencia de inventario
        if not inventario:
            raise serializers.ValidationError({
                'id_producto': f'El producto "{id_producto.nombre_producto}" no existe en el inventario de la sucursal "{sucursal.nombre}".'
            })
        
        # Validar stock suficiente
        if inventario.cantidad < cantidad:
            raise serializers.ValidationError({
                'cantidad': f'Stock insuficiente para "{id_producto.nombre_producto}". Disponible: {inventario.cantidad}, Solicitado: {cantidad}'
            })
        
        # Guardar el detalle con el snapshot
        serializer.save(costo_unitario=costo_actual)
        
        # Descontar del inventario
        inventario.cantidad -= cantidad
        inventario.save()

class ServicioTecnicoViewSet(viewsets.ModelViewSet):
    """
    🔒 AISLADO: Cada sucursal solo ve sus propios servicios técnicos
    Super Admin (1) ve todos los servicios
    """
    queryset = ServicioTecnico.objects.all()  # Base queryset for DRF router
    serializer_class = ServicioTecnicoSerializer
    # Búsqueda server-side
    filter_backends = [filters.SearchFilter]
    search_fields = ['numero_servicio', 'id_cliente__nombre_apellido', 'marca_dispositivo', 
                     'modelo_dispositivo', 'descripcion_problema']
    
    def get_queryset(self):
        user = self.request.user
        queryset = ServicioTecnico.objects.all().order_by('-pk')
        
        # Aislamiento por sucursal (excepto Super Admin)
        if user.id_rol.numero_rol != 1:
            queryset = queryset.filter(id_sucursal=user.id_sucursal)
        
        # Filtro por técnico asignado (para vista "Mis Servicios")
        id_tecnico = self.request.query_params.get('id_tecnico_asignado', None)
        if id_tecnico:
            queryset = queryset.filter(id_tecnico_asignado=id_tecnico)
        
        # Filtro por estado
        estado = self.request.query_params.get('estado', None)
        if estado:
            queryset = queryset.filter(estado=estado)
        
        return queryset
    
    def _resolve_payment_fields(self, costo, adelanto, tipo_pago, monto_efectivo, monto_qr):
        from rest_framework.exceptions import ValidationError

        if monto_efectivo < 0 or monto_qr < 0:
            raise ValidationError({'tipo_pago': 'Los montos de pago no pueden ser negativos.'})

        if tipo_pago == 'Mixto':
            total_mixto = monto_efectivo + monto_qr
            if costo > 0 and total_mixto > costo:
                raise ValidationError({
                    'tipo_pago': 'La suma de Efectivo + QR no puede superar el costo estimado.'
                })
            return monto_efectivo, monto_qr
        if tipo_pago == 'QR':
            return 0, monto_qr if monto_qr > 0 else adelanto
        # Efectivo por defecto
        return monto_efectivo if monto_efectivo > 0 else adelanto, 0

    def perform_create(self, serializer):
        """
        Auto-asignar sucursal y usuario del request.
        Calcular saldo = costo_estimado - adelanto y validar pagos (Efectivo/QR/Mixto)
        """
        user = self.request.user
        
        # Calcular saldo
        costo = serializer.validated_data.get('costo_estimado') or 0
        adelanto = serializer.validated_data.get('adelanto') or 0
        tipo_pago = serializer.validated_data.get('tipo_pago') or 'Efectivo'
        monto_efectivo = serializer.validated_data.get('monto_efectivo') or 0
        monto_qr = serializer.validated_data.get('monto_qr') or 0
        
        # Validar adelanto
        if adelanto > costo:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'adelanto': 'El adelanto no puede ser mayor al costo estimado.'})

        monto_efectivo, monto_qr = self._resolve_payment_fields(
            costo, adelanto, tipo_pago, monto_efectivo, monto_qr
        )
        saldo = costo - adelanto
        
        if user.id_rol.numero_rol == 1:
            # Super Admin puede especificar sucursal; si no envía una, usar la suya
            sucursal = serializer.validated_data.get('id_sucursal') or user.id_sucursal
            serializer.save(
                id_sucursal=sucursal,
                id_usuario=user,
                saldo=saldo,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
        else:
            # Otros: forzar su sucursal y usuario
            serializer.save(
                id_sucursal=user.id_sucursal,
                id_usuario=user,
                saldo=saldo,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
    
    def perform_update(self, serializer):
        """
        Auto-capturar fecha_entrega cuando el estado cambia a 'Entregado'.
        Restricción: Técnico (rol 3) solo puede editar servicios asignados a él.
        Recalcular saldo si cambia costo o adelanto y validar pagos.
        """
        user = self.request.user
        instance = serializer.instance
        
        # Validación: Técnico (rol 3) solo puede editar sus servicios asignados
        if user.id_rol.numero_rol == 3:
            if instance.id_tecnico_asignado_id != user.id_usuario:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied('Solo puedes editar servicios asignados a ti.')
        
        # Recalcular saldo
        costo = serializer.validated_data.get('costo_estimado', instance.costo_estimado) or 0
        adelanto = serializer.validated_data.get('adelanto', instance.adelanto) or 0
        tipo_pago = serializer.validated_data.get('tipo_pago', instance.tipo_pago) or 'Efectivo'
        monto_efectivo = serializer.validated_data.get('monto_efectivo', instance.monto_efectivo) or 0
        monto_qr = serializer.validated_data.get('monto_qr', instance.monto_qr) or 0
        
        # Validar adelanto
        if adelanto > costo:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'adelanto': 'El adelanto no puede ser mayor al costo estimado.'})

        monto_efectivo, monto_qr = self._resolve_payment_fields(
            costo, adelanto, tipo_pago, monto_efectivo, monto_qr
        )
        saldo = costo - adelanto
        
        nuevo_estado = serializer.validated_data.get('estado', instance.estado)
        
        # Si cambia a Entregado y no tiene fecha_entrega, capturarla
        if nuevo_estado == 'Entregado' and not instance.fecha_entrega:
            serializer.save(
                fecha_entrega=timezone.now(),
                saldo=saldo,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
        else:
            serializer.save(
                saldo=saldo,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )

    @action(detail=True, methods=['patch'])
    def anular(self, request, pk=None):
        """
        Anula un servicio técnico.
        PATCH /api/servicios_tecnicos/{id}/anular/
        Roles permitidos: 1 (Super Admin), 2 (Admin), 3 (Técnico), 5 (Técnico y Cajero)
        """
        user = request.user
        
        # RBAC: Roles permitidos: 1, 2, 3, 5
        # Rol 4 (Cajero) NO puede anular
        if user.id_rol.numero_rol not in [1, 2, 3, 5]:
            return Response(
                {'error': 'No tiene permisos para anular servicios'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        servicio = self.get_object()
        
        # Verificar que no esté ya anulado
        if servicio.estado == 'Anulado':
            return Response(
                {'error': 'Este servicio ya está anulado'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Obtener motivo
        motivo = request.data.get('motivo_anulacion', '')
        if not motivo:
            return Response(
                {'error': 'Debe proporcionar un motivo de anulación'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Anular el servicio
        servicio.estado = 'Anulado'
        servicio.motivo_anulacion = motivo
        servicio.fecha_anulacion = timezone.now()
        servicio.save()
        
        return Response({
            'message': 'Servicio anulado correctamente',
            'numero_servicio': servicio.numero_servicio
        })

class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Obtener perfil del usuario autenticado"""
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        """Actualizar perfil del usuario autenticado"""
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
