from decimal import Decimal
from rest_framework import viewsets, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework import filters
from rest_framework.decorators import action
from django.db import transaction
from django.db.models import IntegerField, OuterRef, Q, Subquery, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from .models import (
    Rol, Sucursal, Almacen, Categoria, Usuario, Cliente, Producto, 
    Inventario, Venta, DetalleVenta, ServicioTecnico, PagoServicio,
    CajaInicio, EgresoCaja, IngresoCaja, MovimientoInventario
)
from .serializers import (
    RolSerializer, SucursalSerializer, AlmacenSerializer, CategoriaSerializer, 
    UsuarioSerializer, ClienteSerializer, ProductoSerializer, 
    InventarioSerializer, VentaSerializer, DetalleVentaSerializer, 
    ServicioTecnicoSerializer, UserProfileSerializer, CajaInicioSerializer, EgresoCajaSerializer,
    IngresoCajaSerializer, MovimientoInventarioSerializer
)


def get_or_create_almacen_principal(sucursal):
    if not sucursal:
        return None
    almacen = Almacen.objects.filter(id_sucursal=sucursal, activo=True, es_principal=True).first()
    if not almacen:
        almacen = Almacen.objects.filter(id_sucursal=sucursal, activo=True).first()
    if not almacen:
        almacen, _ = Almacen.objects.get_or_create(
            nombre='Almacén Principal',
            id_sucursal=sucursal,
            defaults={
                'ubicacion': sucursal.direccion or 'Sucursal',
                'es_principal': True,
                'activo': True,
            },
        )
    return almacen


def registrar_movimiento_inventario(
    *,
    producto,
    sucursal,
    usuario,
    tipo_movimiento,
    cantidad,
    stock_anterior,
    stock_nuevo,
    motivo,
    referencia=None,
    sucursal_destino=None,
    almacen=None,
    almacen_destino=None,
):
    if not sucursal or not usuario:
        return None
    return MovimientoInventario.objects.create(
        id_producto=producto,
        id_sucursal=sucursal,
        id_sucursal_destino=sucursal_destino,
        id_almacen=almacen,
        id_almacen_destino=almacen_destino,
        id_usuario=usuario,
        tipo_movimiento=tipo_movimiento,
        cantidad=cantidad,
        stock_anterior=stock_anterior,
        stock_nuevo=stock_nuevo,
        motivo=motivo,
        referencia=referencia,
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
        incluir_inactivas = (
            self.request.query_params.get('incluir_inactivas', 'false').lower() == 'true'
        )
        # Super Admin ve todas (en listado solo activas salvo ?incluir_inactivas=true)
        if user.id_rol.numero_rol == 1:
            qs = Sucursal.objects.all().order_by('pk')
            if self.action == 'list' and not incluir_inactivas:
                qs = qs.filter(activo=True)
            return qs
        # Otros solo ven su sucursal si está activa
        return Sucursal.objects.filter(pk=user.id_sucursal.pk, activo=True).order_by('pk')

    def perform_create(self, serializer):
        sucursal = serializer.save()
        get_or_create_almacen_principal(sucursal)

    def perform_update(self, serializer):
        sucursal = serializer.save()
        Almacen.objects.filter(id_sucursal=sucursal).update(ubicacion=sucursal.direccion or '')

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
        
        # Filtrar activos por defecto solo en el listado
        if self.action == 'list' and not incluir_inactivos:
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

        almacen_id = self.request.query_params.get('id_almacen')
        sucursal = self._get_effective_sucursal()
        if almacen_id:
            stock_subquery = Inventario.objects.filter(
                id_producto=OuterRef('pk'),
                id_almacen_id=almacen_id,
            ).values('cantidad')[:1]
            queryset = queryset.annotate(
                stock_sucursal=Coalesce(
                    Subquery(stock_subquery, output_field=IntegerField()),
                    Value(0),
                    output_field=IntegerField(),
                )
            )
        elif sucursal is not None:
            stock_subquery = (
                Inventario.objects.filter(
                    id_producto=OuterRef('pk'),
                    id_sucursal=sucursal,
                )
                .values('id_producto')
                .annotate(total=Sum('cantidad'))
                .values('total')[:1]
            )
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

        almacen_id = request.data.get('id_almacen')
        if almacen_id:
            almacen = Almacen.objects.filter(pk=almacen_id, id_sucursal=sucursal, activo=True).first()
            if not almacen:
                return Response({'error': 'Almacén no válido para esta sucursal.'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            almacen = get_or_create_almacen_principal(sucursal)

        with transaction.atomic():
            inv, _ = Inventario.objects.select_for_update().get_or_create(
                id_producto=producto,
                id_almacen=almacen,
                defaults={'id_sucursal': sucursal, 'cantidad': 0}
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

            stock_ant = inv.cantidad
            inv.cantidad = nueva_cantidad
            inv.save()

            if stock_ant != nueva_cantidad:
                registrar_movimiento_inventario(
                    producto=producto,
                    sucursal=sucursal,
                    almacen=almacen,
                    usuario=request.user,
                    tipo_movimiento='Ajuste',
                    cantidad=abs(nueva_cantidad - stock_ant),
                    stock_anterior=stock_ant,
                    stock_nuevo=nueva_cantidad,
                    motivo=request.data.get('motivo') or 'Ajuste rápido de stock',
                )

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
        else:
            sucursal = user.id_sucursal

        caja_abierta = CajaInicio.objects.filter(
            id_sucursal=sucursal,
            estado='Abierta',
        ).first()
        if not caja_abierta:
            raise ValidationError({
                'detail': 'No hay una caja abierta en esta sucursal. Realiza primero la apertura en Caja Inicio para poder registrar ventas.'
            })

        serializer.save(
            id_sucursal=sucursal,
            id_usuario=user,
            id_caja=caja_abierta,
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
            inventario = (
                Inventario.objects.filter(
                    id_producto=detalle.id_producto,
                    id_sucursal=venta.id_sucursal,
                )
                .order_by('-id_almacen__es_principal', 'pk')
                .first()
            )
            if inventario:
                stock_ant = inventario.cantidad
                inventario.cantidad += detalle.cantidad
                inventario.save()
                registrar_movimiento_inventario(
                    producto=detalle.id_producto,
                    sucursal=venta.id_sucursal,
                    almacen=inventario.id_almacen,
                    usuario=request.user,
                    tipo_movimiento='Anulación Venta',
                    cantidad=detalle.cantidad,
                    stock_anterior=stock_ant,
                    stock_nuevo=inventario.cantidad,
                    motivo=f"Anulación de venta: {motivo}",
                    referencia=venta.numero_boleta,
                )
        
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
        
        # Buscar inventario de este producto en esta sucursal (prioriza almacén principal o con stock suficiente)
        inventario = (
            Inventario.objects.filter(
                id_producto=id_producto,
                id_sucursal=sucursal,
                cantidad__gte=cantidad,
            )
            .order_by('-id_almacen__es_principal', '-cantidad')
            .first()
        )
        if not inventario:
            inventario = (
                Inventario.objects.filter(
                    id_producto=id_producto,
                    id_sucursal=sucursal,
                )
                .order_by('-id_almacen__es_principal', '-cantidad')
                .first()
            )
        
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
        stock_ant = inventario.cantidad
        inventario.cantidad -= cantidad
        inventario.save()
        registrar_movimiento_inventario(
            producto=id_producto,
            sucursal=sucursal,
            almacen=inventario.id_almacen,
            usuario=self.request.user if self.request else id_venta.id_usuario,
            tipo_movimiento='Venta',
            cantidad=cantidad,
            stock_anterior=stock_ant,
            stock_nuevo=inventario.cantidad,
            motivo='Salida por venta en POS',
            referencia=id_venta.numero_boleta,
        )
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
        queryset = ServicioTecnico.objects.all().prefetch_related('insumos', 'pagos').order_by('-pk')
        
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
        else:
            sucursal = user.id_sucursal

        caja_abierta = CajaInicio.objects.filter(
            id_sucursal=sucursal,
            estado='Abierta',
        ).first()
        if not caja_abierta:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({
                'detail': 'No hay una caja abierta en esta sucursal. Realiza primero la apertura en Caja Inicio para poder registrar servicios.'
            })

        with transaction.atomic():
            servicio = serializer.save(
                id_sucursal=sucursal,
                id_usuario=user,
                id_caja=caja_abierta,
                saldo=saldo,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
            if Decimal(adelanto or 0) > Decimal('0'):
                PagoServicio.objects.create(
                    id_servicio=servicio,
                    id_caja=caja_abierta,
                    id_usuario=user,
                    id_sucursal=sucursal,
                    concepto='Adelanto',
                    monto=Decimal(adelanto),
                    tipo_pago=tipo_pago,
                    monto_efectivo=Decimal(monto_efectivo or 0),
                    monto_qr=Decimal(monto_qr or 0),
                    estado='Activo',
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
        es_superadmin = user.id_rol.numero_rol == 1
        estados_operativos = {'Recibido', 'En Reparación', 'Para Retirar', 'Entregado'}

        if es_superadmin:
            if nuevo_estado != instance.estado and nuevo_estado not in estados_operativos:
                from rest_framework.exceptions import ValidationError
                raise ValidationError({'estado': f'Estado "{nuevo_estado}" no válido para cambio directo.'})
        else:
            transiciones_permitidas = {
                'Recibido': {'Recibido', 'En Reparación', 'Anulado'},
                'En Reparación': {'En Reparación', 'Para Retirar', 'Anulado'},
                'Para Retirar': {'Para Retirar', 'Entregado', 'Anulado'},
                'Entregado': {'Entregado'},
                'Anulado': {'Anulado'},
            }
            if nuevo_estado != instance.estado:
                from rest_framework.exceptions import ValidationError
                permitidos = transiciones_permitidas.get(instance.estado, {instance.estado})
                if nuevo_estado not in permitidos:
                    raise ValidationError({
                        'estado': f'Transición no permitida de "{instance.estado}" a "{nuevo_estado}". Debe avanzar de forma secuencial.'
                    })
                if nuevo_estado == 'Entregado' and Decimal(saldo or 0) > Decimal('0'):
                    raise ValidationError({
                        'estado': 'El servicio tiene un saldo pendiente. Utiliza "Cobrar Saldo / Entregar" en caja para liquidar el pago.'
                    })
        
        # Si cambia a Entregado y no tiene fecha_entrega, capturarla; si Super Admin retrocede desde Entregado, limpiar fecha_entrega
        if nuevo_estado == 'Entregado' and not instance.fecha_entrega:
            serializer.save(
                fecha_entrega=timezone.now(),
                saldo=saldo,
                monto_efectivo=monto_efectivo,
                monto_qr=monto_qr,
            )
        elif es_superadmin and instance.estado == 'Entregado' and nuevo_estado != 'Entregado':
            serializer.save(
                fecha_entrega=None,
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
    def cambiar_estado(self, request, pk=None):
        """
        Avanza secuencialmente el estado del servicio técnico (Recibido -> En Reparación -> Para Retirar).
        Para Super Admin (rol 1), permite mover estados hacia adelante o atrás libremente.
        PATCH /api/servicios_tecnicos/{id}/cambiar_estado/
        """
        user = request.user
        if user.id_rol.numero_rol not in [1, 2, 3, 5]:
            return Response(
                {'error': 'No tiene permisos para actualizar el estado técnico.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        servicio = self.get_object()
        if user.id_rol.numero_rol == 3 and servicio.id_tecnico_asignado_id != user.id_usuario:
            return Response(
                {'error': 'Solo puedes actualizar servicios asignados a ti.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        nuevo_estado = str(request.data.get('estado') or '').strip()
        if user.id_rol.numero_rol == 1:
            estados_validos = {'Recibido', 'En Reparación', 'Para Retirar', 'Entregado'}
            if servicio.estado == 'Anulado':
                return Response(
                    {'error': 'No se puede cambiar el estado de un servicio anulado.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if nuevo_estado not in estados_validos:
                return Response(
                    {'error': f'Estado "{nuevo_estado}" no válido.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            servicio.estado = nuevo_estado
            if nuevo_estado == 'Entregado' and not servicio.fecha_entrega:
                servicio.fecha_entrega = timezone.now()
            elif nuevo_estado != 'Entregado' and servicio.fecha_entrega:
                servicio.fecha_entrega = None
            servicio.save(update_fields=['estado', 'fecha_entrega', 'updated_at'])
            return Response(ServicioTecnicoSerializer(servicio).data)

        secuencia = {
            'Recibido': 'En Reparación',
            'En Reparación': 'Para Retirar',
        }
        esperado = secuencia.get(servicio.estado)
        if not esperado or nuevo_estado != esperado:
            return Response(
                {
                    'error': (
                        f'Transición inválida desde "{servicio.estado}" hacia "{nuevo_estado}". '
                        + (f'El siguiente estado válido es "{esperado}".' if esperado else 'Este servicio ya no admite avance técnico.')
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        servicio.estado = nuevo_estado
        servicio.save(update_fields=['estado', 'updated_at'])
        return Response(ServicioTecnicoSerializer(servicio).data)

    @action(detail=True, methods=['post'])
    def cobrar_saldo(self, request, pk=None):
        """
        Liquida el saldo pendiente en caja y marca el servicio como Entregado.
        Solo habilitado cuando el técnico marcó el servicio como 'Para Retirar'.
        POST /api/servicios_tecnicos/{id}/cobrar_saldo/
        """
        user = request.user
        if user.id_rol.numero_rol not in [1, 2, 4, 5]:
            return Response(
                {'error': 'No tiene permisos para realizar cobros en caja.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        servicio = self.get_object()
        if servicio.estado != 'Para Retirar':
            return Response(
                {
                    'error': (
                        f'El cobro está bloqueado mientras el servicio esté en estado "{servicio.estado}". '
                        'El técnico debe marcarlo primero como terminado (Para Retirar).'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        caja_abierta = CajaInicio.objects.filter(
            id_sucursal=servicio.id_sucursal,
            estado='Abierta',
        ).first()
        if not caja_abierta:
            return Response(
                {
                    'error': 'No hay una caja abierta en esta sucursal. Realiza la apertura en Caja Inicio para liquidar el servicio.'
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        costo = Decimal(servicio.costo_estimado or 0)
        adelanto = Decimal(servicio.adelanto or 0)
        saldo_pendiente = max(Decimal('0'), costo - adelanto)

        tipo_pago = str(request.data.get('tipo_pago') or 'Efectivo').strip()
        if tipo_pago not in ('Efectivo', 'QR', 'Mixto'):
            return Response(
                {'error': 'Método de pago inválido. Usa Efectivo, QR o Mixto.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            monto_efectivo = Decimal(str(request.data.get('monto_efectivo') or 0))
            monto_qr = Decimal(str(request.data.get('monto_qr') or 0))
        except Exception:
            return Response(
                {'error': 'Los montos de pago deben ser numéricos válidos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if monto_efectivo < 0 or monto_qr < 0:
            return Response(
                {'error': 'Los montos de pago no pueden ser negativos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if saldo_pendiente > 0:
            if tipo_pago == 'Efectivo':
                monto_efectivo = saldo_pendiente
                monto_qr = Decimal('0')
            elif tipo_pago == 'QR':
                monto_efectivo = Decimal('0')
                monto_qr = saldo_pendiente
            else:
                if (monto_efectivo + monto_qr) != saldo_pendiente:
                    return Response(
                        {
                            'error': f'En pago mixto, la suma de Efectivo + QR debe ser exactamente Bs {saldo_pendiente:.2f}.'
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
        else:
            monto_efectivo = Decimal('0')
            monto_qr = Decimal('0')

        with transaction.atomic():
            if saldo_pendiente > 0:
                PagoServicio.objects.create(
                    id_servicio=servicio,
                    id_caja=caja_abierta,
                    id_usuario=user,
                    id_sucursal=servicio.id_sucursal,
                    concepto='Liquidación',
                    monto=saldo_pendiente,
                    tipo_pago=tipo_pago,
                    monto_efectivo=monto_efectivo,
                    monto_qr=monto_qr,
                    estado='Activo',
                )
            servicio.saldo = Decimal('0')
            servicio.estado = 'Entregado'
            servicio.fecha_entrega = timezone.now()
            servicio.save(update_fields=['saldo', 'estado', 'fecha_entrega', 'updated_at'])

        return Response(ServicioTecnicoSerializer(servicio).data)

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
        
        # Anular el servicio y sus pagos registrados
        servicio.estado = 'Anulado'
        servicio.motivo_anulacion = motivo
        servicio.fecha_anulacion = timezone.now()
        servicio.save()
        servicio.pagos.filter(estado='Activo').update(estado='Anulado')
        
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


class CajaInicioViewSet(viewsets.ModelViewSet):
    queryset = CajaInicio.objects.select_related('id_usuario', 'id_sucursal').all().order_by('-hora_apertura')
    serializer_class = CajaInicioSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['id_usuario__nombre_apellido', 'observaciones', 'id_sucursal__nombre']

    def get_queryset(self):
        user = self.request.user
        qs = CajaInicio.objects.select_related('id_usuario', 'id_sucursal').all().order_by('-hora_apertura')

        if user.id_rol.numero_rol == 1:
            id_sucursal = self.request.query_params.get('id_sucursal')
            if id_sucursal:
                qs = qs.filter(id_sucursal_id=id_sucursal)
        else:
            qs = qs.filter(id_sucursal=user.id_sucursal)

        estado = self.request.query_params.get('estado')
        if estado:
            qs = qs.filter(estado=estado)

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        if user.id_rol.numero_rol == 1:
            sucursal = serializer.validated_data.get('id_sucursal') or user.id_sucursal
        else:
            sucursal = user.id_sucursal

        if not sucursal:
            raise serializers.ValidationError({
                'id_sucursal': 'El usuario no tiene una sucursal asignada.'
            })

        if CajaInicio.objects.filter(id_sucursal=sucursal, estado='Abierta').exists():
            raise serializers.ValidationError({
                'detail': 'Ya existe una caja abierta para esta sucursal. Ciérrala antes de iniciar una nueva jornada.'
            })

        serializer.save(id_usuario=user, id_sucursal=sucursal)

    def _calcular_resumen_arqueo(self, caja):
        from decimal import Decimal

        ventas_qs = Venta.objects.filter(id_caja=caja, estado='Completada')
        ventas_efectivo = Decimal('0')
        ventas_qr = Decimal('0')
        for v in ventas_qs:
            if v.tipo_pago == 'Mixto':
                ventas_efectivo += v.monto_efectivo or Decimal('0')
                ventas_qr += v.monto_qr or Decimal('0')
            elif v.tipo_pago == 'QR':
                ventas_qr += v.monto_qr if (v.monto_qr or Decimal('0')) > 0 else (v.total_venta or Decimal('0'))
            else:
                ventas_efectivo += v.monto_efectivo if (v.monto_efectivo or Decimal('0')) > 0 else (v.total_venta or Decimal('0'))

        pagos_servicios_qs = PagoServicio.objects.filter(id_caja=caja, estado='Activo')
        servicios_efectivo = Decimal('0')
        servicios_qr = Decimal('0')
        for p in pagos_servicios_qs:
            if p.tipo_pago == 'Mixto':
                servicios_efectivo += p.monto_efectivo or Decimal('0')
                servicios_qr += p.monto_qr or Decimal('0')
            elif p.tipo_pago == 'QR':
                servicios_qr += p.monto_qr if (p.monto_qr or Decimal('0')) > 0 else (p.monto or Decimal('0'))
            else:
                servicios_efectivo += p.monto_efectivo if (p.monto_efectivo or Decimal('0')) > 0 else (p.monto or Decimal('0'))

        # Compatibilidad con servicios antiguos previos a PagoServicio
        servicios_legacy_qs = (
            ServicioTecnico.objects.filter(id_caja=caja, pagos__isnull=True)
            .exclude(estado='Anulado')
        )
        for s in servicios_legacy_qs:
            if s.tipo_pago == 'Mixto':
                servicios_efectivo += s.monto_efectivo or Decimal('0')
                servicios_qr += s.monto_qr or Decimal('0')
            elif s.tipo_pago == 'QR':
                servicios_qr += s.monto_qr if (s.monto_qr or Decimal('0')) > 0 else (s.adelanto or Decimal('0'))
            else:
                servicios_efectivo += s.monto_efectivo if (s.monto_efectivo or Decimal('0')) > 0 else (s.adelanto or Decimal('0'))

        cantidad_servicios_caja = (
            pagos_servicios_qs.values('id_servicio').distinct().count()
            + servicios_legacy_qs.count()
        )

        egresos_qs = EgresoCaja.objects.filter(id_caja=caja, estado='Activo')
        egresos_efectivo = Decimal('0')
        egresos_qr = Decimal('0')
        for e in egresos_qs:
            if e.metodo_pago == 'QR':
                egresos_qr += e.monto or Decimal('0')
            else:
                egresos_efectivo += e.monto or Decimal('0')

        ingresos_qs = IngresoCaja.objects.filter(id_caja=caja, estado='Activo')
        ingresos_efectivo = Decimal('0')
        ingresos_qr = Decimal('0')
        for ing in ingresos_qs:
            if ing.metodo_pago == 'QR':
                ingresos_qr += ing.monto or Decimal('0')
            else:
                ingresos_efectivo += ing.monto or Decimal('0')

        monto_inicial = caja.monto_inicial or Decimal('0')
        monto_inicial_qr = caja.monto_inicial_qr or Decimal('0')
        monto_inicial_transferencia = caja.monto_inicial_transferencia or Decimal('0')
        total_inicial_global = monto_inicial + monto_inicial_qr + monto_inicial_transferencia

        efectivo_esperado = monto_inicial + ventas_efectivo + servicios_efectivo + ingresos_efectivo - egresos_efectivo
        total_qr = monto_inicial_qr + ventas_qr + servicios_qr + ingresos_qr - egresos_qr

        return {
            'monto_inicial': float(monto_inicial),
            'monto_inicial_qr': float(monto_inicial_qr),
            'monto_inicial_transferencia': float(monto_inicial_transferencia),
            'total_inicial_global': float(total_inicial_global),
            'ventas_efectivo': float(ventas_efectivo),
            'ventas_qr': float(ventas_qr),
            'servicios_efectivo': float(servicios_efectivo),
            'servicios_qr': float(servicios_qr),
            'egresos_efectivo': float(egresos_efectivo),
            'egresos_qr': float(egresos_qr),
            'ingresos_efectivo': float(ingresos_efectivo),
            'ingresos_qr': float(ingresos_qr),
            'efectivo_esperado': float(efectivo_esperado),
            'total_qr': float(total_qr),
            'cantidad_ventas': ventas_qs.count(),
            'cantidad_servicios': cantidad_servicios_caja,
            'cantidad_egresos': egresos_qs.count(),
            'cantidad_ingresos': ingresos_qs.count(),
        }

    @action(detail=False, methods=['get'])
    def estado_actual(self, request):
        """Retorna si la sucursal actual tiene una caja abierta y su arqueo en tiempo real"""
        user = request.user
        if user.id_rol.numero_rol == 1:
            id_sucursal = request.query_params.get('id_sucursal') or user.id_sucursal_id
        else:
            id_sucursal = user.id_sucursal_id

        if not id_sucursal:
            return Response({'abierta': False, 'caja': None, 'resumen': None})

        caja = (
            CajaInicio.objects.select_related('id_usuario', 'id_sucursal')
            .filter(id_sucursal_id=id_sucursal, estado='Abierta')
            .order_by('-hora_apertura')
            .first()
        )
        if not caja:
            return Response({'abierta': False, 'caja': None, 'resumen': None})

        return Response({
            'abierta': True,
            'caja': CajaInicioSerializer(caja).data,
            'resumen': self._calcular_resumen_arqueo(caja),
        })

    @action(detail=True, methods=['patch'])
    def cerrar(self, request, pk=None):
        """Realizar arqueo y cerrar la jornada de caja actual"""
        from decimal import Decimal, InvalidOperation

        caja = self.get_object()
        if caja.estado == 'Cerrada':
            return Response(
                {'error': 'Esta caja ya se encuentra cerrada.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        monto_cierre_raw = request.data.get('monto_cierre')
        if monto_cierre_raw in (None, ''):
            return Response(
                {'error': 'Debes ingresar el dinero físico contado (monto de cierre) para realizar el arqueo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            monto_cierre_dec = Decimal(str(monto_cierre_raw))
        except (InvalidOperation, TypeError, ValueError):
            return Response(
                {'error': 'El dinero físico contado debe ser un valor numérico válido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if monto_cierre_dec < 0:
            return Response(
                {'error': 'El dinero físico contado no puede ser negativo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        resumen = self._calcular_resumen_arqueo(caja)
        esperado_dec = Decimal(str(resumen['efectivo_esperado']))
        diferencia_dec = monto_cierre_dec - esperado_dec

        observaciones = request.data.get('observaciones')
        if observaciones is not None and str(observaciones).strip():
            caja.observaciones = str(observaciones).strip()

        caja.monto_cierre = monto_cierre_dec
        caja.ventas_efectivo = Decimal(str(resumen['ventas_efectivo']))
        caja.ventas_qr = Decimal(str(resumen['ventas_qr']))
        caja.servicios_efectivo = Decimal(str(resumen['servicios_efectivo']))
        caja.servicios_qr = Decimal(str(resumen['servicios_qr']))
        caja.egresos_efectivo = Decimal(str(resumen['egresos_efectivo']))
        caja.egresos_qr = Decimal(str(resumen['egresos_qr']))
        caja.ingresos_efectivo = Decimal(str(resumen['ingresos_efectivo']))
        caja.ingresos_qr = Decimal(str(resumen['ingresos_qr']))
        caja.monto_esperado = esperado_dec
        caja.diferencia = diferencia_dec
        caja.estado = 'Cerrada'
        caja.fecha_cierre = timezone.now()
        caja.save()

        return Response(CajaInicioSerializer(caja).data)


class EgresoCajaViewSet(viewsets.ModelViewSet):
    queryset = EgresoCaja.objects.select_related('id_usuario', 'id_sucursal', 'id_caja').all().order_by('-fecha_egreso')
    serializer_class = EgresoCajaSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['concepto', 'nota', 'numero_comprobante', 'id_usuario__nombre_apellido']

    def get_queryset(self):
        user = self.request.user
        qs = EgresoCaja.objects.select_related('id_usuario', 'id_sucursal', 'id_caja').all().order_by('-fecha_egreso')

        if user.id_rol.numero_rol == 1:
            id_sucursal = self.request.query_params.get('id_sucursal')
            if id_sucursal:
                qs = qs.filter(id_sucursal_id=id_sucursal)
        else:
            qs = qs.filter(id_sucursal=user.id_sucursal)

        id_caja = self.request.query_params.get('id_caja')
        if id_caja:
            qs = qs.filter(id_caja_id=id_caja)

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        if user.id_rol.numero_rol == 1:
            sucursal = serializer.validated_data.get('id_sucursal') or user.id_sucursal
        else:
            sucursal = user.id_sucursal

        if not sucursal:
            raise serializers.ValidationError({'id_sucursal': 'El usuario no tiene sucursal asignada.'})

        caja_abierta = CajaInicio.objects.filter(id_sucursal=sucursal, estado='Abierta').first()
        if not caja_abierta:
            raise serializers.ValidationError({
                'detail': 'No hay una caja abierta en esta sucursal. Abre la caja en Caja Inicio antes de registrar egresos.'
            })

        serializer.save(id_usuario=user, id_sucursal=sucursal, id_caja=caja_abierta)

    @action(detail=True, methods=['patch'])
    def anular(self, request, pk=None):
        egreso = self.get_object()
        if egreso.estado == 'Anulado':
            return Response(
                {'error': 'Este egreso ya está anulado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        motivo = request.data.get('motivo_anulacion', '').strip()
        if not motivo:
            return Response(
                {'error': 'Debes indicar un motivo para anular el egreso.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        egreso.estado = 'Anulado'
        egreso.motivo_anulacion = motivo
        egreso.fecha_anulacion = timezone.now()
        egreso.save()
        return Response(EgresoCajaSerializer(egreso).data)


class IngresoCajaViewSet(viewsets.ModelViewSet):
    queryset = IngresoCaja.objects.select_related('id_usuario', 'id_sucursal', 'id_caja').all().order_by('-fecha_ingreso')
    serializer_class = IngresoCajaSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['concepto', 'nota', 'numero_comprobante', 'id_usuario__nombre_apellido']

    def get_queryset(self):
        user = self.request.user
        qs = IngresoCaja.objects.select_related('id_usuario', 'id_sucursal', 'id_caja').all().order_by('-fecha_ingreso')

        if user.id_rol.numero_rol == 1:
            id_sucursal = self.request.query_params.get('id_sucursal')
            if id_sucursal:
                qs = qs.filter(id_sucursal_id=id_sucursal)
        else:
            qs = qs.filter(id_sucursal=user.id_sucursal)

        id_caja = self.request.query_params.get('id_caja')
        if id_caja:
            qs = qs.filter(id_caja_id=id_caja)

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        if user.id_rol.numero_rol == 1:
            sucursal = serializer.validated_data.get('id_sucursal') or user.id_sucursal
        else:
            sucursal = user.id_sucursal

        if not sucursal:
            raise serializers.ValidationError({'id_sucursal': 'El usuario no tiene sucursal asignada.'})

        caja_abierta = CajaInicio.objects.filter(id_sucursal=sucursal, estado='Abierta').first()
        if not caja_abierta:
            raise serializers.ValidationError({
                'detail': 'No hay una caja abierta en esta sucursal. Abre la caja en Caja Inicio antes de registrar ingresos.'
            })

        serializer.save(id_usuario=user, id_sucursal=sucursal, id_caja=caja_abierta)

    @action(detail=True, methods=['patch'])
    def anular(self, request, pk=None):
        ingreso = self.get_object()
        if ingreso.estado == 'Anulado':
            return Response(
                {'error': 'Este ingreso ya está anulado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        motivo = request.data.get('motivo_anulacion', '').strip()
        if not motivo:
            return Response(
                {'error': 'Debes indicar un motivo para anular el ingreso.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ingreso.estado = 'Anulado'
        ingreso.motivo_anulacion = motivo
        ingreso.fecha_anulacion = timezone.now()
        ingreso.save()
        return Response(IngresoCajaSerializer(ingreso).data)


class MovimientoInventarioViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Kardex / Bitácora de movimientos de inventario + acciones para Ingreso,
    Ajuste de inventario y Cambio de Almacén (transferencia entre sucursales).
    """
    queryset = MovimientoInventario.objects.select_related(
        'id_producto', 'id_sucursal', 'id_sucursal_destino', 'id_almacen', 'id_almacen_destino', 'id_usuario'
    ).all().order_by('-fecha_movimiento')
    serializer_class = MovimientoInventarioSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = [
        'id_producto__nombre_producto',
        'id_producto__codigo_barras',
        'motivo',
        'referencia',
        'id_usuario__nombre_apellido',
        'id_almacen__nombre',
    ]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()

        if user.id_rol.numero_rol == 1:
            id_sucursal = self.request.query_params.get('id_sucursal')
            if id_sucursal:
                qs = qs.filter(id_sucursal_id=id_sucursal)
        else:
            qs = qs.filter(id_sucursal=user.id_sucursal)

        id_almacen = self.request.query_params.get('id_almacen')
        if id_almacen:
            qs = qs.filter(id_almacen_id=id_almacen)

        tipo = self.request.query_params.get('tipo_movimiento')
        if tipo:
            if tipo == 'Cambio de Almacén':
                qs = qs.filter(tipo_movimiento__startswith='Cambio de Almacén')
            else:
                qs = qs.filter(tipo_movimiento=tipo)

        fecha_desde = self.request.query_params.get('fecha_desde')
        fecha_hasta = self.request.query_params.get('fecha_hasta')
        if fecha_desde:
            qs = qs.filter(fecha_movimiento__date__gte=fecha_desde)
        if fecha_hasta:
            qs = qs.filter(fecha_movimiento__date__lte=fecha_hasta)

        return qs

    def _resolve_almacen(self, request, param_name='id_almacen'):
        user = request.user
        almacen_id = request.data.get(param_name)
        if almacen_id:
            qs = Almacen.objects.filter(pk=almacen_id, activo=True)
            if user.id_rol.numero_rol != 1:
                qs = qs.filter(id_sucursal=user.id_sucursal)
            return qs.first()
        sucursal = user.id_sucursal
        if user.id_rol.numero_rol == 1 and request.data.get('id_sucursal'):
            sucursal = Sucursal.objects.filter(pk=request.data.get('id_sucursal')).first() or sucursal
        return get_or_create_almacen_principal(sucursal)

    @action(detail=False, methods=['get'])
    def resumen(self, request):
        qs = self.filter_queryset(self.get_queryset())
        return Response({
            'ingresos': qs.filter(tipo_movimiento='Ingreso').count(),
            'cambios_almacen': qs.filter(tipo_movimiento__startswith='Cambio de Almacén').count(),
            'ajustes': qs.filter(tipo_movimiento='Ajuste').count(),
            'ventas': qs.filter(tipo_movimiento='Venta').count(),
            'total_movimientos': qs.count(),
        })

    @action(detail=False, methods=['post'])
    def registrar_ingreso(self, request):
        producto_id = request.data.get('id_producto')
        cantidad_raw = request.data.get('cantidad')
        motivo = str(request.data.get('motivo') or '').strip()
        referencia = str(request.data.get('referencia') or '').strip() or None

        if not producto_id or cantidad_raw in (None, ''):
            return Response({'error': 'Producto y cantidad son obligatorios.'}, status=status.HTTP_400_BAD_REQUEST)
        if not motivo:
            return Response({'error': 'El motivo del ingreso es obligatorio.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            cantidad = int(cantidad_raw)
        except (TypeError, ValueError):
            return Response({'error': 'La cantidad debe ser un entero.'}, status=status.HTTP_400_BAD_REQUEST)

        if cantidad <= 0:
            return Response({'error': 'La cantidad de ingreso debe ser mayor a 0.'}, status=status.HTTP_400_BAD_REQUEST)

        producto = Producto.objects.filter(pk=producto_id).first()
        if not producto:
            return Response({'error': 'Producto no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        if producto.stock_ilimitado:
            return Response({'error': 'El producto tiene stock ilimitado.'}, status=status.HTTP_400_BAD_REQUEST)

        almacen = self._resolve_almacen(request)
        if not almacen:
            return Response({'error': 'Almacén no válido o sin sucursal asignada.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            inv, _ = Inventario.objects.select_for_update().get_or_create(
                id_producto=producto,
                id_almacen=almacen,
                defaults={'id_sucursal': almacen.id_sucursal, 'cantidad': 0},
            )
            stock_ant = inv.cantidad
            inv.cantidad += cantidad
            inv.save()

            mov = registrar_movimiento_inventario(
                producto=producto,
                sucursal=almacen.id_sucursal,
                almacen=almacen,
                usuario=request.user,
                tipo_movimiento='Ingreso',
                cantidad=cantidad,
                stock_anterior=stock_ant,
                stock_nuevo=inv.cantidad,
                motivo=motivo,
                referencia=referencia,
            )

        return Response(MovimientoInventarioSerializer(mov).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def ajustar_inventario(self, request):
        producto_id = request.data.get('id_producto')
        nueva_raw = request.data.get('nueva_cantidad')
        motivo = str(request.data.get('motivo') or '').strip()
        referencia = str(request.data.get('referencia') or '').strip() or None

        if not producto_id or nueva_raw in (None, ''):
            return Response({'error': 'Producto y nueva cantidad son obligatorios.'}, status=status.HTTP_400_BAD_REQUEST)
        if not motivo:
            return Response({'error': 'El motivo del ajuste es obligatorio.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            nueva_cantidad = int(nueva_raw)
        except (TypeError, ValueError):
            return Response({'error': 'La cantidad debe ser un entero.'}, status=status.HTTP_400_BAD_REQUEST)

        if nueva_cantidad < 0:
            return Response({'error': 'El stock no puede ser negativo.'}, status=status.HTTP_400_BAD_REQUEST)

        producto = Producto.objects.filter(pk=producto_id).first()
        if not producto:
            return Response({'error': 'Producto no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        if producto.stock_ilimitado:
            return Response({'error': 'El producto tiene stock ilimitado.'}, status=status.HTTP_400_BAD_REQUEST)

        almacen = self._resolve_almacen(request)
        if not almacen:
            return Response({'error': 'Almacén no válido o sin sucursal asignada.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            inv, _ = Inventario.objects.select_for_update().get_or_create(
                id_producto=producto,
                id_almacen=almacen,
                defaults={'id_sucursal': almacen.id_sucursal, 'cantidad': 0},
            )
            stock_ant = inv.cantidad
            if stock_ant == nueva_cantidad:
                return Response({'error': 'La nueva cantidad es igual al stock actual.'}, status=status.HTTP_400_BAD_REQUEST)

            inv.cantidad = nueva_cantidad
            inv.save()

            mov = registrar_movimiento_inventario(
                producto=producto,
                sucursal=almacen.id_sucursal,
                almacen=almacen,
                usuario=request.user,
                tipo_movimiento='Ajuste',
                cantidad=abs(nueva_cantidad - stock_ant),
                stock_anterior=stock_ant,
                stock_nuevo=nueva_cantidad,
                motivo=motivo,
                referencia=referencia,
            )

        return Response(MovimientoInventarioSerializer(mov).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def transferir(self, request):
        producto_id = request.data.get('id_producto')
        cantidad_raw = request.data.get('cantidad')
        origen_id = request.data.get('id_almacen_origen')
        destino_id = request.data.get('id_almacen_destino')
        motivo = str(request.data.get('motivo') or '').strip()
        referencia = str(request.data.get('referencia') or '').strip() or None

        if not producto_id or cantidad_raw in (None, '') or not origen_id or not destino_id:
            return Response(
                {'error': 'Producto, cantidad, almacén origen y almacén destino son obligatorios.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not motivo:
            return Response({'error': 'El motivo del cambio de almacén es obligatorio.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            cantidad = int(cantidad_raw)
        except (TypeError, ValueError):
            return Response({'error': 'La cantidad debe ser un entero.'}, status=status.HTTP_400_BAD_REQUEST)

        if cantidad <= 0:
            return Response({'error': 'La cantidad a transferir debe ser mayor a 0.'}, status=status.HTTP_400_BAD_REQUEST)

        producto = Producto.objects.filter(pk=producto_id).first()
        if not producto:
            return Response({'error': 'Producto no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        if producto.stock_ilimitado:
            return Response({'error': 'No se puede transferir un producto con stock ilimitado.'}, status=status.HTTP_400_BAD_REQUEST)

        almacen_origen = Almacen.objects.select_related('id_sucursal').filter(pk=origen_id, activo=True).first()
        almacen_destino = Almacen.objects.select_related('id_sucursal').filter(pk=destino_id, activo=True).first()
        if not almacen_origen or not almacen_destino:
            return Response({'error': 'Almacén origen o destino no válido.'}, status=status.HTTP_400_BAD_REQUEST)
        if almacen_origen.id_almacen == almacen_destino.id_almacen:
            return Response({'error': 'El almacén origen y destino deben ser distintos.'}, status=status.HTTP_400_BAD_REQUEST)

        # Restricción temporal: solo transferencias entre almacenes de la misma sucursal
        if almacen_origen.id_sucursal_id != almacen_destino.id_sucursal_id:
            return Response(
                {'error': 'Por el momento solo se permiten transferencias entre almacenes de la misma sucursal.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user
        if user.id_rol.numero_rol != 1 and almacen_origen.id_sucursal_id != user.id_sucursal_id:
            return Response({'error': 'No tienes permiso sobre esta sucursal.'}, status=status.HTTP_403_FORBIDDEN)

        with transaction.atomic():
            inv_origen = Inventario.objects.select_for_update().filter(
                id_producto=producto,
                id_almacen=almacen_origen,
            ).first()
            if not inv_origen or inv_origen.cantidad < cantidad:
                disponible = inv_origen.cantidad if inv_origen else 0
                return Response(
                    {'error': f'Stock insuficiente en "{almacen_origen.nombre}". Disponible: {disponible}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            inv_destino, _ = Inventario.objects.select_for_update().get_or_create(
                id_producto=producto,
                id_almacen=almacen_destino,
                defaults={'id_sucursal': almacen_destino.id_sucursal, 'cantidad': 0},
            )

            ant_origen = inv_origen.cantidad
            inv_origen.cantidad -= cantidad
            inv_origen.save()

            ant_destino = inv_destino.cantidad
            inv_destino.cantidad += cantidad
            inv_destino.save()

            mov_salida = registrar_movimiento_inventario(
                producto=producto,
                sucursal=almacen_origen.id_sucursal,
                almacen=almacen_origen,
                almacen_destino=almacen_destino,
                usuario=request.user,
                tipo_movimiento='Cambio de Almacén (Salida)',
                cantidad=cantidad,
                stock_anterior=ant_origen,
                stock_nuevo=inv_origen.cantidad,
                motivo=f"Transferencia hacia {almacen_destino.nombre}: {motivo}",
                referencia=referencia,
            )
            registrar_movimiento_inventario(
                producto=producto,
                sucursal=almacen_destino.id_sucursal,
                almacen=almacen_destino,
                almacen_destino=almacen_origen,
                usuario=request.user,
                tipo_movimiento='Cambio de Almacén (Entrada)',
                cantidad=cantidad,
                stock_anterior=ant_destino,
                stock_nuevo=inv_destino.cantidad,
                motivo=f"Transferencia desde {almacen_origen.nombre}: {motivo}",
                referencia=referencia,
            )

        return Response(MovimientoInventarioSerializer(mov_salida).data, status=status.HTTP_201_CREATED)


class AlmacenViewSet(viewsets.ModelViewSet):
    """
    Gestión de Almacenes por Sucursal (con búsqueda server-side y soft delete).
    """
    queryset = Almacen.objects.select_related('id_sucursal').all().order_by('-es_principal', 'nombre')
    serializer_class = AlmacenSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre', 'ubicacion', 'id_sucursal__nombre']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().filter(id_sucursal__activo=True)

        incluir_inactivos = self.request.query_params.get('incluir_inactivos', 'false').lower() == 'true'
        if self.action == 'list' and not incluir_inactivos:
            qs = qs.filter(activo=True)

        if user.id_rol.numero_rol == 1:
            id_sucursal = self.request.query_params.get('id_sucursal')
            if id_sucursal:
                qs = qs.filter(id_sucursal_id=id_sucursal)
        else:
            qs = qs.filter(id_sucursal=user.id_sucursal)

        return qs

    def _sync_principal(self, almacen):
        if almacen.es_principal:
            Almacen.objects.filter(id_sucursal=almacen.id_sucursal).exclude(pk=almacen.pk).update(es_principal=False)

    def perform_create(self, serializer):
        user = self.request.user
        if user.id_rol.numero_rol == 1:
            sucursal = serializer.validated_data.get('id_sucursal') or user.id_sucursal
        else:
            sucursal = user.id_sucursal

        if not sucursal:
            raise serializers.ValidationError({'id_sucursal': 'No se pudo determinar la sucursal.'})
        if not sucursal.activo:
            raise serializers.ValidationError({'id_sucursal': 'No se puede registrar un almacén en una sucursal desactivada.'})

        almacen = serializer.save(id_sucursal=sucursal, ubicacion=sucursal.direccion or '')
        self._sync_principal(almacen)

    def perform_update(self, serializer):
        sucursal = serializer.validated_data.get('id_sucursal', serializer.instance.id_sucursal)
        almacen = serializer.save(ubicacion=sucursal.direccion or '')
        self._sync_principal(almacen)

    def destroy(self, request, *args, **kwargs):
        almacen = self.get_object()
        if almacen.es_principal:
            return Response(
                {'error': 'No se puede desactivar el Almacén Principal de la sucursal.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        stock_total = Inventario.objects.filter(id_almacen=almacen).aggregate(total=Sum('cantidad'))['total'] or 0
        if stock_total > 0:
            return Response(
                {'error': f'No se puede desactivar "{almacen.nombre}" porque aún tiene {stock_total} unidades en stock. Transfiere el stock primero.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        almacen.activo = False
        almacen.save()
        return Response({'message': 'Almacén desactivado correctamente'})

    @action(detail=True, methods=['patch'])
    def reactivar(self, request, pk=None):
        almacen = Almacen.objects.filter(pk=pk).first()
        if not almacen:
            return Response({'error': 'Almacén no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        if request.user.id_rol.numero_rol != 1 and almacen.id_sucursal_id != request.user.id_sucursal_id:
            return Response({'error': 'Sin permiso sobre este almacén.'}, status=status.HTTP_403_FORBIDDEN)
        almacen.activo = True
        almacen.save()
        return Response({'message': 'Almacén reactivado correctamente'})
