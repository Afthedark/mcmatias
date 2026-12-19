from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.db.models import Sum, Count, F, Q
from django.utils import timezone
from django.http import HttpResponse
from datetime import datetime, time
from calendar import monthrange
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from decimal import Decimal
from collections import defaultdict
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
import io

from .models import Venta, ServicioTecnico, PagoServicio, Sucursal, EgresoCaja, IngresoCaja, MovimientoInventario

class ReporteBaseView(APIView):
    permission_classes = [IsAuthenticated]

    def get_fechas_filtro(self, request):
        fecha_desde = request.query_params.get('fecha_desde')
        fecha_hasta = request.query_params.get('fecha_hasta')
        
        # Default: Hoy si no se especifica
        if not fecha_desde:
            fecha_desde = timezone.localdate()
        else:
            fecha_desde = datetime.strptime(str(fecha_desde), '%Y-%m-%d').date()
            
        if not fecha_hasta:
            fecha_hasta = timezone.localdate()
        else:
            fecha_hasta = datetime.strptime(str(fecha_hasta), '%Y-%m-%d').date()
            
        # Ajustar horas para cubrir todo el día
        fecha_desde_dt = timezone.make_aware(datetime.combine(fecha_desde, time.min))
        fecha_hasta_dt = timezone.make_aware(datetime.combine(fecha_hasta, time.max))
        
        return fecha_desde_dt, fecha_hasta_dt

    def get_sucursal_filtro(self, request):
        user = request.user
        # Super Admin: puede filtrar por id_sucursal recibido
        if user.id_rol.numero_rol == 1:
            sucursal_id = request.query_params.get('id_sucursal')
            if sucursal_id:
                return sucursal_id
            return None # Todas las sucursales
        else:
            # Otros roles: forzados a su sucursal
            return user.id_sucursal.id_sucursal

    def get_nombre_sucursal(self, sucursal_id):
        if sucursal_id:
            return (
                Sucursal.objects.filter(pk=sucursal_id)
                .values_list('nombre', flat=True)
                .first()
                or 'Sucursal'
            )
        return 'Todas las Sucursales'


EXCEL_CURRENCY_FMT = '"Bs "#,##0.00'


def get_excel_styles():
    thin = Side(style='thin', color='CBD5E1')
    return {
        'border': Border(left=thin, right=thin, top=thin, bottom=thin),
        'fill_title': PatternFill(start_color='1E293B', end_color='1E293B', fill_type='solid'),
        'fill_meta': PatternFill(start_color='F1F5F9', end_color='F1F5F9', fill_type='solid'),
        'fill_summary': PatternFill(start_color='0F172A', end_color='0F172A', fill_type='solid'),
        'fill_zebra': PatternFill(start_color='F8FAFC', end_color='F8FAFC', fill_type='solid'),
        'fill_total': PatternFill(start_color='E2E8F0', end_color='E2E8F0', fill_type='solid'),
        'font_title': Font(name='Calibri', size=14, bold=True, color='FFFFFF'),
        'font_header': Font(name='Calibri', size=10, bold=True, color='FFFFFF'),
        'font_bold': Font(name='Calibri', size=10, bold=True, color='0F172A'),
        'font_regular': Font(name='Calibri', size=10, color='1E293B'),
    }


def apply_excel_banner(ws, total_cols, title_text, sucursal_name, periodo_text, styles):
    last_col = get_column_letter(total_cols)
    ws.merge_cells(f'A1:{last_col}1')
    ws['A1'] = title_text
    ws['A1'].font = styles['font_title']
    ws['A1'].fill = styles['fill_title']
    ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
    ws.row_dimensions[1].height = 28

    generado_str = timezone.localtime(timezone.now()).strftime('%d/%m/%Y %H:%M')
    ws['A2'] = 'Sucursal:'
    ws['B2'] = sucursal_name
    ws['D2'] = 'Período:'
    ws['E2'] = periodo_text
    ws['G2'] = 'Generado:'
    ws['H2'] = generado_str
    for ref in ('A2', 'D2', 'G2'):
        ws[ref].font = styles['font_bold']
        ws[ref].fill = styles['fill_meta']
    for ref in ('B2', 'E2', 'H2'):
        ws[ref].font = styles['font_regular']


def auto_fit_excel_columns(ws, start_row, end_row, total_cols, max_width=36):
    for col_idx in range(1, total_cols + 1):
        col_letter = get_column_letter(col_idx)
        max_len = 11
        for row_i in range(start_row, end_row + 1):
            val = ws.cell(row=row_i, column=col_idx).value
            if val is not None:
                max_len = max(max_len, len(str(val)))
        ws.column_dimensions[col_letter].width = min(max_len + 4, max_width)

class ReporteVentasDashboardView(ReporteBaseView):
    def get(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        
        queryset_base = Venta.objects.filter(
            fecha_venta__range=(fecha_desde, fecha_hasta)
        )
        
        if sucursal_id:
            queryset_base = queryset_base.filter(id_sucursal_id=sucursal_id)

        # 1. Gráfico de Estados (Completada vs Anulada) - Usamos el queryset base
        por_estado = queryset_base.values('estado').annotate(cantidad=Count('id_venta')).order_by('-estado') # Completada primero
        data_estados = {
            'labels': [item['estado'] for item in por_estado],
            'data': [item['cantidad'] for item in por_estado]
        }

        # 2. Filtrar para el resto de KPIs y gráficos (Solo Completadas)
        queryset = queryset_base.filter(estado='Completada')
            
        ventas_por_dia = defaultdict(lambda: {"total": Decimal("0"), "cantidad": 0, "costo": Decimal("0")})
        
        # Necesitamos iterar para calcular costos (ya que precio_compra está en Producto, no en DetalleVenta)
        # Optimizamos con prefetch_related
        queryset_con_detalle = queryset.prefetch_related('detalleventa_set__id_producto')
        
        total_costo_global = Decimal("0")
        
        for venta in queryset_con_detalle:
            dia_local = timezone.localtime(venta.fecha_venta).date()
            ventas_por_dia[dia_local]["total"] += venta.total_venta or Decimal("0")
            ventas_por_dia[dia_local]["cantidad"] += 1
            
            # Calcular costo usando snapshot
            costo_venta = Decimal("0")
            for detalle in venta.detalleventa_set.all():
                costo_venta += detalle.costo_unitario * detalle.cantidad
            
            ventas_por_dia[dia_local]["costo"] += costo_venta
            total_costo_global += costo_venta

        labels = []
        data_monto = []
        data_cantidad = []
        data_ganancia = [] # Nueva serie
        
        for dia in sorted(ventas_por_dia.keys()):
            labels.append(dia.strftime('%d/%m/%Y'))
            total_dia = float(ventas_por_dia[dia]["total"])
            costo_dia = float(ventas_por_dia[dia]["costo"])
            
            data_monto.append(total_dia)
            data_cantidad.append(ventas_por_dia[dia]["cantidad"])
            data_ganancia.append(total_dia - costo_dia)
            
        # Totales Generales
        total_acumulado = queryset.aggregate(Sum('total_venta'))['total_venta__sum'] or 0
        total_transacciones = queryset.count()
        total_ganancia = total_acumulado - total_costo_global
        
        por_tipo_pago = queryset.values('tipo_pago').annotate(
            total=Count('tipo_pago'),
            monto=Sum('total_venta')
        )
        
        data_tipo_pago = {
            'labels': [item['tipo_pago'] for item in por_tipo_pago],
            'data': [item['monto'] for item in por_tipo_pago]
        }
        
        # Productos Más Vendidos... (Sin cambios)
        from api.models import DetalleVenta
        ventas_ids = queryset.values_list('id_venta', flat=True)
        productos_vendidos = DetalleVenta.objects.filter(id_venta__in=ventas_ids).values('id_producto__nombre_producto').annotate(
            cantidad_total=Sum('cantidad'),
            monto_total=Sum(F('cantidad') * F('precio_venta'))
        ).order_by('-cantidad_total')[:10]
        
        data_productos = {
            'labels': [item['id_producto__nombre_producto'] for item in productos_vendidos],
            'data': [item['cantidad_total'] for item in productos_vendidos],
            'monto': [float(item['monto_total']) for item in productos_vendidos]
        }
        
        # Horas... (Sin cambios)
        horas_dict = {i: 0 for i in range(24)}
        for fecha_venta in queryset.values_list('fecha_venta', flat=True):
            hora_local = timezone.localtime(fecha_venta).hour
            horas_dict[hora_local] += 1
        data_por_hora = {
            'labels': [f"{h:02d}:00" for h in range(24)],
            'data': [horas_dict[h] for h in range(24)]
        }

        # Vendedores... (Sin cambios)
        racha_vendedores = queryset.values('id_usuario__nombre_apellido').annotate(
            cantidad_ventas=Count('id_venta'),
            monto_total=Sum('total_venta')
        ).order_by('-cantidad_ventas')[:10]
        data_vendedores = {
            'labels': [item['id_usuario__nombre_apellido'] or 'Sin Usuario' for item in racha_vendedores],
            'data': [item['cantidad_ventas'] for item in racha_vendedores],
            'monto': [float(item['monto_total']) for item in racha_vendedores]
        }

        return Response({
            'grafico_dias': {
                'labels': labels,
                'datasets': [
                    {'label': 'Monto Vendido (Bs)', 'data': data_monto},
                    {'label': 'Ganancia (Bs)', 'data': data_ganancia}, # Nuevo
                    {'label': 'Cantidad Ventas', 'data': data_cantidad}
                ]
            },
            'grafico_pago': data_tipo_pago,
            'grafico_productos': data_productos,
            'grafico_hora': data_por_hora,
            'grafico_vendedores': data_vendedores,
            'grafico_estados': data_estados,
            'kpis': {
                'total_monto': total_acumulado,
                'total_transacciones': total_transacciones,
                'total_ganancia': total_ganancia # Nuevo KPI
            }
        })

class ReporteVentasPDFView(ReporteBaseView):
    def get(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        
        queryset = Venta.objects.filter(
            fecha_venta__range=(fecha_desde, fecha_hasta)
        ).select_related('id_cliente', 'id_usuario', 'id_sucursal').order_by('-fecha_venta')
        
        if sucursal_id:
            queryset = queryset.filter(id_sucursal_id=sucursal_id)
            
        # Generar PDF
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        elements = []
        styles = getSampleStyleSheet()
        
        # Titulo
        titulo = f"Reporte de Ventas"
        if sucursal_id:
            sucursal = Sucursal.objects.get(pk=sucursal_id)
            titulo += f" - {sucursal.nombre}"
        else:
            titulo += " - Todas las Sucursales"
            
        elements.append(Paragraph(titulo, styles['Title']))
        elements.append(Paragraph(f"Desde: {fecha_desde.strftime('%d/%m/%Y')} Hasta: {fecha_hasta.strftime('%d/%m/%Y')}", styles['Normal']))
        elements.append(Spacer(1, 20))
        
        # Tabla con columnas detalladas
        data_tabla = [['#', 'Fecha', 'Boleta', 'Cliente', 'Vendedor', 'Estado', 
                       'P. Compra', 'P. Venta', 'Ganancia']]
        
        total_general = 0.0
        total_costo_general = 0.0
        anuladas_rows = []
        
        queryset = queryset.prefetch_related('detalleventa_set')
        
        for idx, v in enumerate(queryset, start=1):
            es_anulado = v.estado == 'Anulada'
            estado = "Anulada" if es_anulado else "Completada"
            
            # Calcular usando snapshots
            precio_compra = 0.0
            precio_venta = 0.0
            
            for det in v.detalleventa_set.all():
                precio_compra += float(det.costo_unitario * det.cantidad)
                precio_venta += float(det.precio_venta * det.cantidad)
            if precio_venta == 0.0 and v.total_venta:
                precio_venta = float(v.total_venta)

            if es_anulado:
                anuladas_rows.append(idx)
            else:
                total_general += precio_venta
                total_costo_general += precio_compra
            
            ganancia = precio_venta - precio_compra
            
            row = [
                idx,
                timezone.localtime(v.fecha_venta).strftime('%d/%m/%Y %H:%M'),
                v.numero_boleta,
                v.id_cliente.nombre_apellido if v.id_cliente else 'S/N',
                v.id_usuario.nombre_apellido if v.id_usuario else 'S/N',
                estado,
                f"{precio_compra:.2f}",
                f"{precio_venta:.2f}",
                f"{ganancia:.2f}"
            ]
            data_tabla.append(row)
            
        # Fila Total
        total_row_idx = len(data_tabla)
        data_tabla.append(['', '', '', '', '', 'TOTAL (ACTIVAS):', 
                          f"{total_costo_general:.2f}", 
                          f"{total_general:.2f}", 
                          f"{total_general - total_costo_general:.2f}"])

        table_style_cmds = [
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('BACKGROUND', (0, total_row_idx), (-1, total_row_idx), colors.HexColor('#e2e8f0')),
            ('FONTNAME', (0, total_row_idx), (-1, total_row_idx), 'Helvetica-Bold'),
        ]
        for r_idx in anuladas_rows:
            table_style_cmds.extend([
                ('BACKGROUND', (0, r_idx), (-1, r_idx), colors.HexColor('#fee2e2')),
                ('TEXTCOLOR', (0, r_idx), (-1, r_idx), colors.HexColor('#991b1b')),
                ('FONTNAME', (0, r_idx), (-1, r_idx), 'Helvetica-Bold'),
            ])
            
        t = Table(data_tabla, colWidths=[30, 85, 70, 80, 80, 65, 60, 60, 60])
        t.setStyle(TableStyle(table_style_cmds))
        elements.append(t)
        
        # --- RESUMEN FINANCIERO ---
        elements.append(Spacer(1, 20))
        elements.append(Paragraph("Resumen Financiero", styles['Heading2']))
        
        # Usar totales ya calculados
        ganancia_total = total_general - total_costo_general
        
        data_resumen = [
            ['Total Ventas (Ingresos)', f"{total_general:.2f} Bs"],
            ['Costo (Productos)', f"{total_costo_general:.2f} Bs"],
            ['Ganancia (Utilidad)', f"{ganancia_total:.2f} Bs"]
        ]
        
        t_resumen = Table(data_resumen, colWidths=[200, 100])
        t_resumen.setStyle(TableStyle([
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
            ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
            ('FONTNAME', (0, 2), (-1, 2), 'Helvetica-Bold'), # Negrita para fila de Ganancia
            ('TEXTCOLOR', (0, 2), (-1, 2), colors.green),
        ]))
        elements.append(t_resumen)
        
        doc.build(elements)
        buffer.seek(0)
        return HttpResponse(buffer, content_type='application/pdf')

class ReporteVentasExcelView(ReporteBaseView):
    def get(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        nombre_sucursal = self.get_nombre_sucursal(sucursal_id)

        queryset = Venta.objects.filter(
            fecha_venta__range=(fecha_desde, fecha_hasta)
        ).select_related('id_cliente', 'id_usuario', 'id_sucursal').prefetch_related('detalleventa_set').order_by('-fecha_venta')

        if sucursal_id:
            queryset = queryset.filter(id_sucursal_id=sucursal_id)

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Reporte Ventas"

        styles = get_excel_styles()
        fill_hdr = PatternFill(start_color='1D4ED8', end_color='1D4ED8', fill_type='solid')
        periodo_str = f"{timezone.localtime(fecha_desde).strftime('%d/%m/%Y')} - {timezone.localtime(fecha_hasta).strftime('%d/%m/%Y')}"
        apply_excel_banner(ws, 12, 'MULTICENTRO MATIAS — REPORTE DE VENTAS', nombre_sucursal, periodo_str, styles)

        total_compra_global = 0.0
        total_venta_global = 0.0
        total_ganancia_global = 0.0
        completadas_count = 0
        anuladas_count = 0

        rows_buffer = []
        for idx, v in enumerate(queryset, start=1):
            precio_compra_total = 0.0
            precio_venta_total = 0.0

            for det in v.detalleventa_set.all():
                precio_compra_total += float(det.costo_unitario * det.cantidad)
                precio_venta_total += float(det.precio_venta * det.cantidad)
            if precio_venta_total == 0.0 and v.total_venta:
                precio_venta_total = float(v.total_venta)

            ganancia = precio_venta_total - precio_compra_total

            if v.estado == 'Anulada':
                anuladas_count += 1
            else:
                completadas_count += 1
                total_compra_global += precio_compra_total
                total_venta_global += precio_venta_total
                total_ganancia_global += ganancia

            rows_buffer.append([
                idx,
                timezone.localtime(v.fecha_venta).strftime('%d/%m/%Y %H:%M'),
                v.numero_boleta or f"VTA-{v.id_venta}",
                v.id_cliente.nombre_apellido if v.id_cliente else 'Público General',
                v.id_usuario.nombre_apellido if v.id_usuario else '-',
                v.id_sucursal.nombre if v.id_sucursal else '-',
                v.tipo_pago,
                v.estado,
                v.motivo_anulacion or '',
                precio_compra_total,
                precio_venta_total,
                ganancia,
            ])

        # Resumen Financiero
        ws.merge_cells('A4:F4')
        ws['A4'] = 'RESUMEN FINANCIERO DE VENTAS'
        ws['A4'].font = styles['font_header']
        ws['A4'].fill = styles['fill_summary']
        ws.row_dimensions[4].height = 22

        summary_rows = [
            ('Total Vendido', total_venta_global, 'Costo Total', total_compra_global, 'Ganancia Neta', total_ganancia_global),
            ('Ventas Completadas', completadas_count, 'Ventas Anuladas', anuladas_count, 'Total Registros', completadas_count + anuladas_count),
        ]
        for r_idx, row_vals in enumerate(summary_rows, start=5):
            for c_idx, val in enumerate(row_vals, start=1):
                cell = ws.cell(row=r_idx, column=c_idx, value=val)
                cell.border = styles['border']
                if c_idx in (1, 3, 5):
                    cell.font = styles['font_bold']
                    cell.fill = styles['fill_meta']
                else:
                    cell.font = styles['font_bold'] if r_idx == 5 and c_idx in (2, 6) else styles['font_regular']
                    if r_idx == 5:
                        cell.number_format = EXCEL_CURRENCY_FMT

        # Tabla principal
        start_row = 8
        headers = ['#', 'Fecha', 'Boleta', 'Cliente', 'Vendedor', 'Sucursal', 'Tipo Pago', 'Estado', 'Motivo Anulación', 'Precio Compra', 'Precio Venta', 'Ganancia']
        ws.row_dimensions[start_row].height = 22
        for c_idx, h in enumerate(headers, start=1):
            cell = ws.cell(row=start_row, column=c_idx, value=h)
            cell.font = styles['font_header']
            cell.fill = fill_hdr
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = styles['border']

        fill_anulado = PatternFill(start_color='FEE2E2', end_color='FEE2E2', fill_type='solid')
        font_anulado = Font(name='Calibri', size=10, bold=True, color='991B1B')

        curr_row = start_row + 1
        for idx, row_data in enumerate(rows_buffer):
            es_anulada = row_data[7] == 'Anulada'
            for c_idx, val in enumerate(row_data, start=1):
                cell = ws.cell(row=curr_row, column=c_idx, value=val)
                cell.border = styles['border']
                if es_anulada:
                    cell.fill = fill_anulado
                    cell.font = font_anulado
                else:
                    cell.font = styles['font_regular']
                    if idx % 2 == 1:
                        cell.fill = styles['fill_zebra']
                if c_idx in (10, 11, 12):
                    cell.number_format = EXCEL_CURRENCY_FMT
                    cell.alignment = Alignment(horizontal='right', vertical='center')
            curr_row += 1

        # Fila Totales
        ws.cell(row=curr_row, column=1, value='TOTALES (ACTIVAS)').font = styles['font_bold']
        for c_idx in range(1, 13):
            ws.cell(row=curr_row, column=c_idx).fill = styles['fill_total']
            ws.cell(row=curr_row, column=c_idx).border = styles['border']
        for col_i, val in ((10, total_compra_global), (11, total_venta_global), (12, total_ganancia_global)):
            t_cell = ws.cell(row=curr_row, column=col_i, value=val)
            t_cell.font = styles['font_bold']
            t_cell.number_format = EXCEL_CURRENCY_FMT

        auto_fit_excel_columns(ws, 2, curr_row, 12)

        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = f'attachment; filename=ventas_{timezone.localdate().strftime("%Y%m%d")}.xlsx'
        wb.save(response)
        return response

# --- SERVICIOS TÉCNICOS ---

class ReporteServiciosDashboardView(ReporteBaseView):
    def get(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        
        queryset = ServicioTecnico.objects.filter(
            fecha_inicio__range=(fecha_desde, fecha_hasta)
        )
        
        if sucursal_id:
            queryset = queryset.filter(id_sucursal_id=sucursal_id)
            
        # Agrupación por Estado
        por_estado = queryset.values('estado').annotate(
            total=Count('estado')
        )
        
        # Agrupación por Marca
        por_marca = queryset.values('marca_dispositivo').annotate(
            total=Count('marca_dispositivo')
        ).order_by('-total')[:5] # Top 5
        
        # Datos cronológicos (opcional, por recepción)
        servicios_por_dia = defaultdict(int)
        for fecha_inicio in queryset.values_list('fecha_inicio', flat=True):
            dia_local = timezone.localtime(fecha_inicio).date()
            servicios_por_dia[dia_local] += 1

        labels_dia = [dia.strftime('%d/%m') for dia in sorted(servicios_por_dia.keys())]
        data_dia = [servicios_por_dia[dia] for dia in sorted(servicios_por_dia.keys())]

        # Agrupación por Técnico (Solo Entregados)
        por_tecnico = queryset.filter(estado='Entregado').values('id_tecnico_asignado__nombre_apellido').annotate(
                total=Count('id_servicio')
        ).order_by('-total')[:10]  # Top 10 técnicos

        labels_tecnico = [item['id_tecnico_asignado__nombre_apellido'] or 'Sin Asignar' for item in por_tecnico]
        data_tecnico = [item['total'] for item in por_tecnico]

        # Distribución por Hora del Día
        horas_dict = {i: 0 for i in range(24)}
        for fecha_inicio in queryset.values_list('fecha_inicio', flat=True):
            hora_local = timezone.localtime(fecha_inicio).hour
            horas_dict[hora_local] += 1
        
        data_por_hora = {
            'labels': [f"{h:02d}:00" for h in range(24)],
            'data': [horas_dict[h] for h in range(24)]
        }

        detalle_qs = queryset.select_related(
            'id_cliente', 'id_sucursal', 'id_tecnico_asignado'
        ).prefetch_related('insumos').order_by('-fecha_inicio')

        detalle_servicios = []
        for s in detalle_qs:
            cobro_val = float(s.costo_estimado or 0)
            rep_val = float(s.costo_repuesto or 0)
            detalle_servicios.append({
                'id_servicio': s.id_servicio,
                'numero_servicio': s.numero_servicio or f"ST-{s.id_servicio}",
                'fecha_inicio': timezone.localtime(s.fecha_inicio).strftime('%d/%m/%Y %H:%M') if s.fecha_inicio else '',
                'fecha_entrega': timezone.localtime(s.fecha_entrega).strftime('%d/%m/%Y %H:%M') if s.fecha_entrega else None,
                'sucursal': s.id_sucursal.nombre if s.id_sucursal else '-',
                'cliente': s.id_cliente.nombre_apellido if s.id_cliente else '-',
                'dispositivo': f"{s.marca_dispositivo} {s.modelo_dispositivo}".strip(),
                'estado': s.estado,
                'tecnico': s.id_tecnico_asignado.nombre_apellido if s.id_tecnico_asignado else 'Sin asignar',
                'insumos': [
                    {
                        'id_insumo': ins.id_insumo,
                        'nombre': ins.nombre,
                        'costo': float(ins.costo or 0),
                    }
                    for ins in s.insumos.all()
                ],
                'costo_repuesto': rep_val,
                'costo_estimado': cobro_val,
                'utilidad': cobro_val - rep_val,
            })

        return Response({
            'grafico_estado': {
                'labels': [item['estado'] for item in por_estado],
                'data': [item['total'] for item in por_estado]
            },
            'grafico_marca': {
                'labels': [item['marca_dispositivo'] for item in por_marca],
                'data': [item['total'] for item in por_marca]
            },
            'grafico_evolucion': {
                'labels': labels_dia,
                'data': data_dia
            },
            'grafico_tecnicos': {
                'labels': labels_tecnico,
                'data': data_tecnico
            },
            'grafico_hora': {
                'labels': data_por_hora['labels'],
                'data': data_por_hora['data']
            },
            'kpis': {
                # 1. Entregados (Realizados/Cobrados)
                'monto_entregado': queryset.filter(estado='Entregado').aggregate(Sum('costo_estimado'))['costo_estimado__sum'] or 0,
                'transacciones_entregado': queryset.filter(estado='Entregado').count(),
                'costo_repuesto_entregado': queryset.filter(estado='Entregado').aggregate(Sum('costo_repuesto'))['costo_repuesto__sum'] or 0,
                'utilidad_entregado': (
                    (queryset.filter(estado='Entregado').aggregate(Sum('costo_estimado'))['costo_estimado__sum'] or 0)
                    - (queryset.filter(estado='Entregado').aggregate(Sum('costo_repuesto'))['costo_repuesto__sum'] or 0)
                ),
                'utilidad_proyectada': (
                    (queryset.exclude(estado='Anulado').aggregate(Sum('costo_estimado'))['costo_estimado__sum'] or 0)
                    - (queryset.exclude(estado='Anulado').aggregate(Sum('costo_repuesto'))['costo_repuesto__sum'] or 0)
                ),
                
                # 2. Para Retirar (Listos para entrega)
                'monto_para_retirar': queryset.filter(estado='Para Retirar').aggregate(Sum('costo_estimado'))['costo_estimado__sum'] or 0,
                'transacciones_para_retirar': queryset.filter(estado='Para Retirar').count(),
                
                # 3. En Proceso (En Taller)
                'monto_en_reparacion': queryset.filter(estado='En Reparación').aggregate(Sum('costo_estimado'))['costo_estimado__sum'] or 0,
                'transacciones_en_reparacion': queryset.filter(estado='En Reparación').count()
            },
            'detalle_servicios': detalle_servicios,
        })

class ReporteServiciosPDFView(ReporteBaseView):
    def get(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        nombre_sucursal = self.get_nombre_sucursal(sucursal_id)

        queryset = ServicioTecnico.objects.filter(
            fecha_inicio__range=(fecha_desde, fecha_hasta)
        ).select_related('id_cliente', 'id_tecnico_asignado').prefetch_related('insumos').order_by('-fecha_inicio')

        if sucursal_id:
            queryset = queryset.filter(id_sucursal_id=sucursal_id)

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=landscape(letter),
            leftMargin=24,
            rightMargin=24,
            topMargin=28,
            bottomMargin=28,
        )
        elements = []
        styles = getSampleStyleSheet()
        cell_style = ParagraphStyle(
            'PdfCell',
            parent=styles['Normal'],
            fontSize=7,
            leading=8.5,
        )
        cell_anulado_style = ParagraphStyle(
            'PdfCellAnulado',
            parent=cell_style,
            textColor=colors.HexColor('#991b1b'),
            fontName='Helvetica-Bold',
        )

        elements.append(Paragraph("Reporte de Servicios Técnicos", styles['Title']))
        elements.append(
            Paragraph(
                f"<b>Sucursal:</b> {nombre_sucursal} &nbsp;|&nbsp; <b>Período:</b> {timezone.localtime(fecha_desde).strftime('%d/%m/%Y')} - {timezone.localtime(fecha_hasta).strftime('%d/%m/%Y')}",
                styles['Normal'],
            )
        )
        elements.append(Spacer(1, 14))

        data_tabla = [[
            '#', 'Recepción', 'Entrega', 'Ticket', 'Cliente', 'Dispositivo',
            'Insumos / Repuestos', 'Estado', 'Téc. asignado', 'Repuesto', 'Cobro', 'Utilidad'
        ]]
        total_estimado = 0.0
        total_repuesto = 0.0
        total_utilidad = 0.0
        anuladas_rows = []

        for idx, s in enumerate(queryset, start=1):
            es_anulado = s.estado == 'Anulado'
            cobro_val = float(s.costo_estimado or 0)
            rep_val = float(s.costo_repuesto or 0)
            util_val = cobro_val - rep_val
            if es_anulado:
                anuladas_rows.append(idx)
            else:
                total_estimado += cobro_val
                total_repuesto += rep_val
                total_utilidad += util_val

            insumos_list = list(s.insumos.all())
            if insumos_list:
                insumos_html = '<br/>'.join(
                    f"• {ins.nombre} (Bs {float(ins.costo or 0):.2f})"
                    for ins in insumos_list
                )
            else:
                insumos_html = '-'

            row = [
                idx,
                timezone.localtime(s.fecha_inicio).strftime('%d/%m/%Y'),
                timezone.localtime(s.fecha_entrega).strftime('%d/%m/%Y') if s.fecha_entrega else '-',
                s.numero_servicio,
                (s.id_cliente.nombre_apellido[:18] if s.id_cliente else '-'),
                f"{s.marca_dispositivo} {s.modelo_dispositivo}"[:20],
                Paragraph(insumos_html, cell_anulado_style if es_anulado else cell_style),
                s.estado,
                (s.id_tecnico_asignado.nombre_apellido[:15] if s.id_tecnico_asignado else '-'),
                f"{rep_val:.2f}",
                f"{cobro_val:.2f}",
                f"{util_val:.2f}",
            ]
            data_tabla.append(row)

        total_row_idx = len(data_tabla)
        data_tabla.append(['', '', '', '', '', '', '', '', 'TOTAL (ACTIVOS):', f"{total_repuesto:.2f}", f"{total_estimado:.2f}", f"{total_utilidad:.2f}"])

        table_style_cmds = [
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0369a1')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('FONTSIZE', (0, 0), (-1, -1), 7.5),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (9, 1), (11, -1), 'RIGHT'),
            ('BACKGROUND', (0, total_row_idx), (-1, total_row_idx), colors.HexColor('#e2e8f0')),
            ('FONTNAME', (0, total_row_idx), (-1, total_row_idx), 'Helvetica-Bold'),
        ]
        for r_idx in anuladas_rows:
            table_style_cmds.extend([
                ('BACKGROUND', (0, r_idx), (-1, r_idx), colors.HexColor('#fee2e2')),
                ('TEXTCOLOR', (0, r_idx), (-1, r_idx), colors.HexColor('#991b1b')),
                ('FONTNAME', (0, r_idx), (-1, r_idx), 'Helvetica-Bold'),
            ])

        col_widths = [22, 52, 52, 62, 78, 80, 148, 58, 62, 43, 43, 44]
        t = Table(data_tabla, colWidths=col_widths, repeatRows=1)
        t.setStyle(TableStyle(table_style_cmds))
        elements.append(t)
        
        doc.build(elements)
        buffer.seek(0)
        return HttpResponse(buffer, content_type='application/pdf')

class ReporteServiciosExcelView(ReporteBaseView):
    def get(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        nombre_sucursal = self.get_nombre_sucursal(sucursal_id)

        queryset = ServicioTecnico.objects.filter(
            fecha_inicio__range=(fecha_desde, fecha_hasta)
        ).select_related('id_cliente', 'id_sucursal', 'id_tecnico_asignado').prefetch_related('insumos').order_by('-fecha_inicio')

        if sucursal_id:
            queryset = queryset.filter(id_sucursal_id=sucursal_id)

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Servicios Técnicos"

        styles = get_excel_styles()
        fill_hdr = PatternFill(start_color='0369A1', end_color='0369A1', fill_type='solid')
        periodo_str = f"{timezone.localtime(fecha_desde).strftime('%d/%m/%Y')} - {timezone.localtime(fecha_hasta).strftime('%d/%m/%Y')}"
        apply_excel_banner(ws, 15, 'MULTICENTRO MATIAS — REPORTE DE SERVICIOS TÉCNICOS', nombre_sucursal, periodo_str, styles)

        monto_entregado = 0.0
        monto_retirar = 0.0
        monto_reparacion = 0.0
        total_adelantos = 0.0
        total_costos = 0.0
        total_repuestos = 0.0
        total_utilidad = 0.0
        repuesto_entregado = 0.0
        utilidad_entregado = 0.0

        rows_buffer = []
        for idx, s in enumerate(queryset, start=1):
            costo_val = float(s.costo_estimado or 0)
            repuesto_val = float(s.costo_repuesto or 0)
            utilidad_val = costo_val - repuesto_val
            adelanto_val = float(s.adelanto or 0)

            if s.estado == 'Entregado':
                monto_entregado += costo_val
                repuesto_entregado += repuesto_val
                utilidad_entregado += utilidad_val
            elif s.estado == 'Para Retirar':
                monto_retirar += costo_val
            elif s.estado == 'En Reparación':
                monto_reparacion += costo_val

            if s.estado != 'Anulado':
                total_adelantos += adelanto_val
                total_costos += costo_val
                total_repuestos += repuesto_val
                total_utilidad += utilidad_val

            insumos_detalle = '\n'.join(
                f"• {ins.nombre} (Bs {float(ins.costo or 0):.2f})"
                for ins in s.insumos.all()
            ) or '-'

            rows_buffer.append([
                idx,
                s.numero_servicio or f"ST-{s.id_servicio}",
                timezone.localtime(s.fecha_inicio).strftime('%d/%m/%Y %H:%M') if s.fecha_inicio else '',
                timezone.localtime(s.fecha_entrega).strftime('%d/%m/%Y %H:%M') if s.fecha_entrega else '-',
                s.id_sucursal.nombre if s.id_sucursal else '-',
                s.id_cliente.nombre_apellido if s.id_cliente else '-',
                f"{s.marca_dispositivo} {s.modelo_dispositivo}".strip(),
                s.descripcion_problema,
                insumos_detalle,
                s.estado,
                s.id_tecnico_asignado.nombre_apellido if s.id_tecnico_asignado else 'Sin asignar',
                adelanto_val,
                repuesto_val,
                costo_val,
                utilidad_val,
            ])

        # Resumen de Servicios
        ws.merge_cells('A4:F4')
        ws['A4'] = 'RESUMEN DE SERVICIOS TÉCNICOS'
        ws['A4'].font = styles['font_header']
        ws['A4'].fill = styles['fill_summary']
        ws.row_dimensions[4].height = 22

        summary_rows = [
            ('Entregados', monto_entregado, 'Repuestos (Entreg.)', repuesto_entregado, 'Utilidad (Entreg.)', utilidad_entregado),
            ('Para Retirar', monto_retirar, 'En Reparación', monto_reparacion, 'Adelantos Activos', total_adelantos),
            ('Cobro Activo Total', total_costos, 'Utilidad Activa Total', total_utilidad, 'Total Órdenes', len(rows_buffer)),
        ]
        for r_idx, row_vals in enumerate(summary_rows, start=5):
            for c_idx, val in enumerate(row_vals, start=1):
                cell = ws.cell(row=r_idx, column=c_idx, value=val)
                cell.border = styles['border']
                if c_idx in (1, 3, 5):
                    cell.font = styles['font_bold']
                    cell.fill = styles['fill_meta']
                else:
                    cell.font = styles['font_bold'] if (r_idx in (5, 7) and c_idx in (2, 4, 6)) else styles['font_regular']
                    if not (r_idx == 7 and c_idx == 6):
                        cell.number_format = EXCEL_CURRENCY_FMT

        # Tabla principal
        start_row = 9
        headers = ['#', 'Nro Servicio', 'Fecha Recepción', 'Fecha Entrega', 'Sucursal', 'Cliente', 'Dispositivo', 'Problema', 'Insumos / Repuestos', 'Estado', 'Téc. Asignado', 'Adelanto', 'Costo Repuesto', 'Monto a Cobrar', 'Utilidad']
        ws.row_dimensions[start_row].height = 22
        for c_idx, h in enumerate(headers, start=1):
            cell = ws.cell(row=start_row, column=c_idx, value=h)
            cell.font = styles['font_header']
            cell.fill = fill_hdr
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = styles['border']

        fill_anulado = PatternFill(start_color='FEE2E2', end_color='FEE2E2', fill_type='solid')
        font_anulado = Font(name='Calibri', size=10, bold=True, color='991B1B')

        curr_row = start_row + 1
        for idx, row_data in enumerate(rows_buffer):
            es_anulado = row_data[9] == 'Anulado'
            for c_idx, val in enumerate(row_data, start=1):
                cell = ws.cell(row=curr_row, column=c_idx, value=val)
                cell.border = styles['border']
                if es_anulado:
                    cell.fill = fill_anulado
                    cell.font = font_anulado
                else:
                    cell.font = styles['font_regular']
                    if idx % 2 == 1:
                        cell.fill = styles['fill_zebra']
                if c_idx == 9:
                    cell.alignment = Alignment(vertical='center', wrap_text=True)
                if c_idx in (12, 13, 14, 15):
                    cell.number_format = EXCEL_CURRENCY_FMT
                    cell.alignment = Alignment(horizontal='right', vertical='center')
            curr_row += 1

        # Fila Totales
        ws.cell(row=curr_row, column=1, value='TOTALES (ACTIVOS)').font = styles['font_bold']
        for c_idx in range(1, 16):
            ws.cell(row=curr_row, column=c_idx).fill = styles['fill_total']
            ws.cell(row=curr_row, column=c_idx).border = styles['border']
        for col_i, val in ((12, total_adelantos), (13, total_repuestos), (14, total_costos), (15, total_utilidad)):
            t_cell = ws.cell(row=curr_row, column=col_i, value=val)
            t_cell.font = styles['font_bold']
            t_cell.number_format = EXCEL_CURRENCY_FMT

        auto_fit_excel_columns(ws, 2, curr_row, 15)

        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = f'attachment; filename=servicios_{timezone.localdate().strftime("%Y%m%d")}.xlsx'
        wb.save(response)
        return response


# --- COBRANZAS Y EGRESOS ---

class CobranzasBaseView(ReporteBaseView):
    def get_rango_cobranzas(self, request):
        hoy = timezone.localdate()
        fecha_desde_str = request.query_params.get('fecha_desde')
        fecha_hasta_str = request.query_params.get('fecha_hasta')

        if fecha_desde_str:
            try:
                fecha_desde = datetime.strptime(str(fecha_desde_str), '%Y-%m-%d').date()
            except ValueError:
                fecha_desde = hoy
        else:
            fecha_desde = hoy

        if fecha_hasta_str:
            try:
                fecha_hasta = datetime.strptime(str(fecha_hasta_str), '%Y-%m-%d').date()
            except ValueError:
                fecha_hasta = fecha_desde
        else:
            fecha_hasta = fecha_desde

        if fecha_hasta < fecha_desde:
            fecha_desde, fecha_hasta = fecha_hasta, fecha_desde

        es_mismo_dia = fecha_desde == fecha_hasta
        periodo = 'diario' if es_mismo_dia else 'rango'
        etiqueta = (
            fecha_desde.strftime('%d/%m/%Y')
            if es_mismo_dia
            else f"{fecha_desde.strftime('%d/%m/%Y')} - {fecha_hasta.strftime('%d/%m/%Y')}"
        )

        desde_dt = timezone.make_aware(datetime.combine(fecha_desde, time.min))
        hasta_dt = timezone.make_aware(datetime.combine(fecha_hasta, time.max))
        return periodo, desde_dt, hasta_dt, etiqueta

    def _venta_montos(self, v):
        if v.tipo_pago == 'Mixto':
            efec = v.monto_efectivo or Decimal('0')
            qr = v.monto_qr or Decimal('0')
        elif v.tipo_pago == 'QR':
            efec = Decimal('0')
            qr = v.monto_qr if (v.monto_qr or Decimal('0')) > 0 else (v.total_venta or Decimal('0'))
        else:
            efec = v.monto_efectivo if (v.monto_efectivo or Decimal('0')) > 0 else (v.total_venta or Decimal('0'))
            qr = Decimal('0')
        return efec, qr

    def _servicio_montos(self, s):
        if s.tipo_pago == 'Mixto':
            efec = s.monto_efectivo or Decimal('0')
            qr = s.monto_qr or Decimal('0')
        elif s.tipo_pago == 'QR':
            efec = Decimal('0')
            qr = s.monto_qr if (s.monto_qr or Decimal('0')) > 0 else (s.adelanto or Decimal('0'))
        else:
            efec = s.monto_efectivo if (s.monto_efectivo or Decimal('0')) > 0 else (s.adelanto or Decimal('0'))
            qr = Decimal('0')
        return efec, qr

    def build_cobranzas_payload(self, request):
        periodo, desde_dt, hasta_dt, etiqueta = self.get_rango_cobranzas(request)
        sucursal_id = self.get_sucursal_filtro(request)

        ventas_qs = (
            Venta.objects.select_related('id_cliente', 'id_usuario', 'id_sucursal')
            .filter(estado='Completada', fecha_venta__range=(desde_dt, hasta_dt))
            .order_by('-fecha_venta')
        )
        pagos_servicios_qs = (
            PagoServicio.objects.select_related(
                'id_servicio__id_cliente', 'id_usuario', 'id_sucursal'
            )
            .filter(estado='Activo', fecha_pago__range=(desde_dt, hasta_dt))
            .order_by('-fecha_pago')
        )
        servicios_legacy_qs = (
            ServicioTecnico.objects.select_related('id_cliente', 'id_usuario', 'id_sucursal')
            .filter(pagos__isnull=True, fecha_inicio__range=(desde_dt, hasta_dt))
            .exclude(estado='Anulado')
            .order_by('-fecha_inicio')
        )
        egresos_qs = (
            EgresoCaja.objects.select_related('id_usuario', 'id_sucursal')
            .filter(fecha_egreso__range=(desde_dt, hasta_dt))
            .order_by('-fecha_egreso')
        )
        ingresos_caja_qs = (
            IngresoCaja.objects.select_related('id_usuario', 'id_sucursal')
            .filter(estado='Activo', fecha_ingreso__range=(desde_dt, hasta_dt))
            .order_by('-fecha_ingreso')
        )

        if sucursal_id:
            ventas_qs = ventas_qs.filter(id_sucursal_id=sucursal_id)
            pagos_servicios_qs = pagos_servicios_qs.filter(id_sucursal_id=sucursal_id)
            servicios_legacy_qs = servicios_legacy_qs.filter(id_sucursal_id=sucursal_id)
            egresos_qs = egresos_qs.filter(id_sucursal_id=sucursal_id)
            ingresos_caja_qs = ingresos_caja_qs.filter(id_sucursal_id=sucursal_id)
            nombre_sucursal = (
                Sucursal.objects.filter(pk=sucursal_id)
                .values_list('nombre', flat=True)
                .first()
                or 'Sucursal'
            )
        else:
            nombre_sucursal = 'Todas las Sucursales'

        cobrado_efectivo = Decimal('0')
        cobrado_qr = Decimal('0')
        movimientos_cobranzas = []

        evolucion_ingresos = defaultdict(float)
        evolucion_egresos = defaultdict(float)

        def bucket_key(dt):
            local_dt = timezone.localtime(dt)
            return local_dt.strftime('%H:00') if periodo == 'diario' else local_dt.strftime('%d/%m')

        for v in ventas_qs:
            efec, qr = self._venta_montos(v)
            total = efec + qr
            cobrado_efectivo += efec
            cobrado_qr += qr
            evolucion_ingresos[bucket_key(v.fecha_venta)] += float(total)
            movimientos_cobranzas.append({
                'id': f"V-{v.id_venta}",
                'tipo': 'Venta',
                'documento': v.numero_boleta or f"VTA-{v.id_venta}",
                'fecha': timezone.localtime(v.fecha_venta).isoformat(),
                'cliente': v.id_cliente.nombre_apellido if v.id_cliente else 'Público General',
                'usuario': v.id_usuario.nombre_apellido if v.id_usuario else '-',
                'sucursal': v.id_sucursal.nombre if v.id_sucursal else '-',
                'tipo_pago': v.tipo_pago,
                'monto_efectivo': float(efec),
                'monto_qr': float(qr),
                'total': float(total),
            })

        for p in pagos_servicios_qs:
            if p.tipo_pago == 'Mixto':
                efec = p.monto_efectivo or Decimal('0')
                qr = p.monto_qr or Decimal('0')
            elif p.tipo_pago == 'QR':
                efec = Decimal('0')
                qr = p.monto_qr if (p.monto_qr or Decimal('0')) > 0 else (p.monto or Decimal('0'))
            else:
                efec = p.monto_efectivo if (p.monto_efectivo or Decimal('0')) > 0 else (p.monto or Decimal('0'))
                qr = Decimal('0')

            total = efec + qr
            if total <= 0:
                continue
            cobrado_efectivo += efec
            cobrado_qr += qr
            evolucion_ingresos[bucket_key(p.fecha_pago)] += float(total)
            srv = p.id_servicio
            movimientos_cobranzas.append({
                'id': f"PS-{p.id_pago}",
                'tipo': f"Servicio ({p.concepto})",
                'documento': srv.numero_servicio or f"ST-{srv.id_servicio}",
                'fecha': timezone.localtime(p.fecha_pago).isoformat(),
                'cliente': srv.id_cliente.nombre_apellido if srv.id_cliente else '-',
                'usuario': p.id_usuario.nombre_apellido if p.id_usuario else '-',
                'sucursal': p.id_sucursal.nombre if p.id_sucursal else '-',
                'tipo_pago': p.tipo_pago,
                'monto_efectivo': float(efec),
                'monto_qr': float(qr),
                'total': float(total),
            })

        for s in servicios_legacy_qs:
            efec, qr = self._servicio_montos(s)
            total = efec + qr
            if total <= 0:
                continue
            cobrado_efectivo += efec
            cobrado_qr += qr
            evolucion_ingresos[bucket_key(s.fecha_inicio)] += float(total)
            movimientos_cobranzas.append({
                'id': f"S-{s.id_servicio}",
                'tipo': 'Servicio Técnico',
                'documento': s.numero_servicio or f"ST-{s.id_servicio}",
                'fecha': timezone.localtime(s.fecha_inicio).isoformat(),
                'cliente': s.id_cliente.nombre_apellido if s.id_cliente else '-',
                'usuario': s.id_usuario.nombre_apellido if s.id_usuario else '-',
                'sucursal': s.id_sucursal.nombre if s.id_sucursal else '-',
                'tipo_pago': s.tipo_pago,
                'monto_efectivo': float(efec),
                'monto_qr': float(qr),
                'total': float(total),
            })

        for ing in ingresos_caja_qs:
            monto_dec = ing.monto or Decimal('0')
            if monto_dec <= 0:
                continue
            if ing.metodo_pago == 'QR':
                efec = Decimal('0')
                qr = monto_dec
            else:
                efec = monto_dec
                qr = Decimal('0')
            cobrado_efectivo += efec
            cobrado_qr += qr
            evolucion_ingresos[bucket_key(ing.fecha_ingreso)] += float(monto_dec)
            movimientos_cobranzas.append({
                'id': f"IC-{ing.id_ingreso}",
                'tipo': f"Ingreso Caja ({ing.categoria})",
                'documento': ing.numero_comprobante or f"ING-{ing.id_ingreso}",
                'fecha': timezone.localtime(ing.fecha_ingreso).isoformat(),
                'cliente': f"{ing.concepto} — {ing.nota}"[:70],
                'usuario': ing.id_usuario.nombre_apellido if ing.id_usuario else '-',
                'sucursal': ing.id_sucursal.nombre if ing.id_sucursal else '-',
                'tipo_pago': ing.metodo_pago,
                'monto_efectivo': float(efec),
                'monto_qr': float(qr),
                'total': float(monto_dec),
            })

        movimientos_cobranzas.sort(key=lambda item: item['fecha'], reverse=True)

        egresos_efectivo = Decimal('0')
        egresos_qr = Decimal('0')
        cantidad_egresos_activos = 0
        movimientos_egresos = []

        for e in egresos_qs:
            monto_dec = e.monto or Decimal('0')
            if e.estado == 'Activo':
                cantidad_egresos_activos += 1
                if e.metodo_pago == 'QR':
                    egresos_qr += monto_dec
                else:
                    egresos_efectivo += monto_dec
                evolucion_egresos[bucket_key(e.fecha_egreso)] += float(monto_dec)

            movimientos_egresos.append({
                'id_egreso': e.id_egreso,
                'id_caja': e.id_caja_id,
                'fecha': timezone.localtime(e.fecha_egreso).isoformat(),
                'concepto': e.concepto,
                'categoria': e.categoria,
                'metodo_pago': e.metodo_pago,
                'monto': float(monto_dec),
                'numero_comprobante': e.numero_comprobante or '',
                'nota': e.nota,
                'usuario': e.id_usuario.nombre_apellido if e.id_usuario else '-',
                'sucursal': e.id_sucursal.nombre if e.id_sucursal else '-',
                'estado': e.estado,
                'motivo_anulacion': e.motivo_anulacion or '',
            })

        total_cobrado = cobrado_efectivo + cobrado_qr
        total_egresos = egresos_efectivo + egresos_qr
        saldo_neto = total_cobrado - total_egresos

        all_buckets = sorted(set(evolucion_ingresos.keys()) | set(evolucion_egresos.keys()))

        return {
            'periodo': periodo,
            'etiqueta_periodo': etiqueta,
            'nombre_sucursal': nombre_sucursal,
            'kpis': {
                'total_cobrado': float(total_cobrado),
                'cobrado_efectivo': float(cobrado_efectivo),
                'cobrado_qr': float(cobrado_qr),
                'total_egresos': float(total_egresos),
                'egresos_efectivo': float(egresos_efectivo),
                'egresos_qr': float(egresos_qr),
                'saldo_neto': float(saldo_neto),
                'cantidad_cobranzas': len(movimientos_cobranzas),
                'cantidad_egresos': cantidad_egresos_activos,
            },
            'grafico_evolucion': {
                'labels': all_buckets,
                'ingresos': [evolucion_ingresos[b] for b in all_buckets],
                'egresos': [evolucion_egresos[b] for b in all_buckets],
            },
            'grafico_metodos': {
                'labels': ['Efectivo', 'QR'],
                'data': [float(cobrado_efectivo), float(cobrado_qr)],
            },
            'movimientos_cobranzas': movimientos_cobranzas,
            'movimientos_egresos': movimientos_egresos,
        }


class ReporteCobranzasDashboardView(CobranzasBaseView):
    def get(self, request):
        return Response(self.build_cobranzas_payload(request))


class ReporteCobranzasPDFView(CobranzasBaseView):
    def get(self, request):
        payload = self.build_cobranzas_payload(request)
        kpis = payload['kpis']

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(
            Paragraph(
                f"Reporte Cobranzas y Egresos de Caja ({payload['etiqueta_periodo']})",
                styles['Title'],
            )
        )
        elements.append(
            Paragraph(
                f"<b>Sucursal:</b> {payload['nombre_sucursal']}",
                styles['Normal'],
            )
        )
        elements.append(Spacer(1, 10))

        resumen_data = [
            ['Total Cobrado', f"Bs {kpis['total_cobrado']:.2f}", 'Cobrado Efectivo', f"Bs {kpis['cobrado_efectivo']:.2f}"],
            ['Total Egresos', f"Bs {kpis['total_egresos']:.2f}", 'Cobrado QR', f"Bs {kpis['cobrado_qr']:.2f}"],
            ['Saldo Neto', f"Bs {kpis['saldo_neto']:.2f}", 'Operaciones', f"{kpis['cantidad_cobranzas']} cobros / {kpis['cantidad_egresos']} egresos"],
        ]
        resumen_table = Table(resumen_data, colWidths=[110, 130, 110, 170])
        resumen_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#eef2ff')),
            ('BACKGROUND', (2, 0), (2, -1), colors.HexColor('#eef2ff')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
        ]))
        elements.append(resumen_table)
        elements.append(Spacer(1, 14))

        elements.append(Paragraph("Detalle de Cobranzas", styles['Heading2']))
        cob_rows = [['Tipo', 'Documento', 'Cliente', 'Método', 'Efectivo', 'QR', 'Total']]
        for c in payload['movimientos_cobranzas'][:100]:
            cob_rows.append([
                c['tipo'],
                c['documento'],
                c['cliente'][:22],
                c['tipo_pago'],
                f"Bs {c['monto_efectivo']:.2f}",
                f"Bs {c['monto_qr']:.2f}",
                f"Bs {c['total']:.2f}",
            ])
        cob_table = Table(cob_rows, colWidths=[75, 80, 115, 55, 65, 65, 65])
        cob_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e293b')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.grey),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
        ]))
        elements.append(cob_table)
        elements.append(Spacer(1, 14))

        elements.append(Paragraph("Detalle de Egresos de Caja", styles['Heading2']))
        egr_rows = [['Concepto', 'Categoría', 'Método', 'Nota', 'Responsable', 'Estado', 'Monto']]
        for e in payload['movimientos_egresos'][:100]:
            egr_rows.append([
                e['concepto'][:22],
                e['categoria'][:18],
                e['metodo_pago'],
                e['nota'][:28],
                e['usuario'][:18],
                e['estado'],
                f"Bs {e['monto']:.2f}",
            ])
        egr_table = Table(egr_rows, colWidths=[85, 75, 50, 115, 75, 55, 65])
        egr_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#991b1b')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.grey),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
        ]))
        elements.append(egr_table)

        doc.build(elements)
        buffer.seek(0)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename=cobranzas_{payload["periodo"]}_{timezone.localdate().strftime("%Y%m%d")}.pdf'
        return response


class ReporteCobranzasExcelView(CobranzasBaseView):
    def get(self, request):
        payload = self.build_cobranzas_payload(request)
        kpis = payload['kpis']

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Cobranzas"

        # Estilos corporativos
        thin_side = Side(style='thin', color='CBD5E1')
        border_all = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

        fill_title = PatternFill(start_color='1E293B', end_color='1E293B', fill_type='solid')
        fill_meta_label = PatternFill(start_color='F1F5F9', end_color='F1F5F9', fill_type='solid')
        fill_summary_hdr = PatternFill(start_color='0F172A', end_color='0F172A', fill_type='solid')
        fill_cob_hdr = PatternFill(start_color='047857', end_color='047857', fill_type='solid')
        fill_egr_hdr = PatternFill(start_color='B91C1C', end_color='B91C1C', fill_type='solid')
        fill_zebra = PatternFill(start_color='F8FAFC', end_color='F8FAFC', fill_type='solid')
        fill_total = PatternFill(start_color='E2E8F0', end_color='E2E8F0', fill_type='solid')

        font_title = Font(name='Calibri', size=14, bold=True, color='FFFFFF')
        font_header = Font(name='Calibri', size=10, bold=True, color='FFFFFF')
        font_bold = Font(name='Calibri', size=10, bold=True, color='0F172A')
        font_regular = Font(name='Calibri', size=10, color='1E293B')

        currency_fmt = '"Bs "#,##0.00'
        generado_str = timezone.localtime(timezone.now()).strftime('%d/%m/%Y %H:%M')

        # Título principal
        ws.merge_cells('A1:J1')
        ws['A1'] = 'MULTICENTRO MATIAS — REPORTE COBRANZAS Y EGRESOS DE CAJA'
        ws['A1'].font = font_title
        ws['A1'].fill = fill_title
        ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
        ws.row_dimensions[1].height = 28

        # Metadatos (Sucursal, Período, Generado)
        ws['A2'] = 'Sucursal:'
        ws['B2'] = payload['nombre_sucursal']
        ws['D2'] = 'Período:'
        ws['E2'] = payload['etiqueta_periodo']
        ws['G2'] = 'Generado:'
        ws['H2'] = generado_str
        for cell_ref in ('A2', 'D2', 'G2'):
            ws[cell_ref].font = font_bold
            ws[cell_ref].fill = fill_meta_label
        for cell_ref in ('B2', 'E2', 'H2'):
            ws[cell_ref].font = font_regular

        # Cuadro de Resumen Financiero
        ws.merge_cells('A4:F4')
        ws['A4'] = 'RESUMEN FINANCIERO DEL PERÍODO'
        ws['A4'].font = font_header
        ws['A4'].fill = fill_summary_hdr
        ws['A4'].alignment = Alignment(horizontal='left', vertical='center')
        ws.row_dimensions[4].height = 22

        summary_rows = [
            ('Total Cobrado', kpis['total_cobrado'], 'Cobrado en Efectivo', kpis['cobrado_efectivo'], 'Cobrado por QR', kpis['cobrado_qr']),
            ('Total Egresos', kpis['total_egresos'], 'Egresos en Efectivo', kpis['egresos_efectivo'], 'Egresos por QR', kpis['egresos_qr']),
            ('Saldo Neto', kpis['saldo_neto'], 'Cant. Cobros', kpis['cantidad_cobranzas'], 'Cant. Egresos', kpis['cantidad_egresos']),
        ]
        for r_idx, row_vals in enumerate(summary_rows, start=5):
            for c_idx, val in enumerate(row_vals, start=1):
                cell = ws.cell(row=r_idx, column=c_idx, value=val)
                cell.border = border_all
                if c_idx in (1, 3, 5):
                    cell.font = font_bold
                    cell.fill = fill_meta_label
                else:
                    cell.font = font_bold if r_idx == 7 and c_idx == 2 else font_regular
                    if isinstance(val, (int, float)) and not (r_idx == 7 and c_idx in (4, 6)):
                        cell.number_format = currency_fmt

        # Tabla de Cobranzas
        start_row = 9
        cob_headers = ['Tipo', 'Documento', 'Fecha', 'Cliente', 'Responsable', 'Sucursal', 'Método', 'Efectivo', 'QR', 'Total']
        ws.row_dimensions[start_row].height = 22
        for c_idx, h in enumerate(cob_headers, start=1):
            cell = ws.cell(row=start_row, column=c_idx, value=h)
            cell.font = font_header
            cell.fill = fill_cob_hdr
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = border_all

        curr_row = start_row + 1
        for idx, c in enumerate(payload['movimientos_cobranzas']):
            row_data = [
                c['tipo'],
                c['documento'],
                c['fecha'][:16].replace('T', ' '),
                c['cliente'],
                c['usuario'],
                c['sucursal'],
                c['tipo_pago'],
                c['monto_efectivo'],
                c['monto_qr'],
                c['total'],
            ]
            for c_idx, val in enumerate(row_data, start=1):
                cell = ws.cell(row=curr_row, column=c_idx, value=val)
                cell.font = font_regular
                cell.border = border_all
                if idx % 2 == 1:
                    cell.fill = fill_zebra
                if c_idx in (8, 9, 10):
                    cell.number_format = currency_fmt
                    cell.alignment = Alignment(horizontal='right', vertical='center')
            curr_row += 1

        # Fila Total Cobranzas
        ws.cell(row=curr_row, column=1, value='TOTAL COBRANZAS').font = font_bold
        for c_idx in range(1, 11):
            ws.cell(row=curr_row, column=c_idx).fill = fill_total
            ws.cell(row=curr_row, column=c_idx).border = border_all
        for col_i, val in ((8, kpis['cobrado_efectivo']), (9, kpis['cobrado_qr']), (10, kpis['total_cobrado'])):
            t_cell = ws.cell(row=curr_row, column=col_i, value=val)
            t_cell.font = font_bold
            t_cell.number_format = currency_fmt

        # Autoajuste de columnas hoja Cobranzas
        for col_idx in range(1, 11):
            col_letter = get_column_letter(col_idx)
            max_len = 12
            for row_i in range(2, curr_row + 1):
                v = ws.cell(row=row_i, column=col_idx).value
                if v is not None:
                    max_len = max(max_len, len(str(v)))
            ws.column_dimensions[col_letter].width = min(max_len + 4, 34)

        # Hoja 2: Egresos de Caja
        ws_egr = wb.create_sheet(title="Egresos de Caja")
        ws_egr.merge_cells('A1:K1')
        ws_egr['A1'] = f"MULTICENTRO MATIAS — EGRESOS DE CAJA ({payload['nombre_sucursal']} | {payload['etiqueta_periodo']})"
        ws_egr['A1'].font = font_title
        ws_egr['A1'].fill = fill_egr_hdr
        ws_egr['A1'].alignment = Alignment(horizontal='center', vertical='center')
        ws_egr.row_dimensions[1].height = 28

        egr_headers = ['ID', 'Fecha', 'Concepto', 'Categoría', 'Método', 'Comprobante', 'Nota', 'Responsable', 'Sucursal', 'Estado', 'Monto']
        ws_egr.row_dimensions[3].height = 22
        for c_idx, h in enumerate(egr_headers, start=1):
            cell = ws_egr.cell(row=3, column=c_idx, value=h)
            cell.font = font_header
            cell.fill = fill_egr_hdr
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = border_all

        egr_row = 4
        for idx, e in enumerate(payload['movimientos_egresos']):
            row_data = [
                e['id_egreso'],
                e['fecha'][:16].replace('T', ' '),
                e['concepto'],
                e['categoria'],
                e['metodo_pago'],
                e['numero_comprobante'] or '-',
                e['nota'],
                e['usuario'],
                e['sucursal'],
                e['estado'],
                e['monto'],
            ]
            for c_idx, val in enumerate(row_data, start=1):
                cell = ws_egr.cell(row=egr_row, column=c_idx, value=val)
                cell.font = font_regular
                cell.border = border_all
                if idx % 2 == 1:
                    cell.fill = fill_zebra
                if c_idx == 11:
                    cell.number_format = currency_fmt
                    cell.alignment = Alignment(horizontal='right', vertical='center')
            egr_row += 1

        ws_egr.cell(row=egr_row, column=1, value='TOTAL EGRESOS ACTIVOS').font = font_bold
        for c_idx in range(1, 12):
            ws_egr.cell(row=egr_row, column=c_idx).fill = fill_total
            ws_egr.cell(row=egr_row, column=c_idx).border = border_all
        t_egr = ws_egr.cell(row=egr_row, column=11, value=kpis['total_egresos'])
        t_egr.font = font_bold
        t_egr.number_format = currency_fmt

        for col_idx in range(1, 12):
            col_letter = get_column_letter(col_idx)
            max_len = 12
            for row_i in range(3, egr_row + 1):
                v = ws_egr.cell(row=row_i, column=col_idx).value
                if v is not None:
                    max_len = max(max_len, len(str(v)))
            ws_egr.column_dimensions[col_letter].width = min(max_len + 4, 38)

        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = f'attachment; filename=cobranzas_{payload["periodo"]}_{timezone.localdate().strftime("%Y%m%d")}.xlsx'
        wb.save(response)
        return response


# --- KARDEX / MOVIMIENTOS DE INVENTARIO ---

class InventarioMovimientosBaseView(ReporteBaseView):
    def get_movimientos_queryset(self, request):
        fecha_desde, fecha_hasta = self.get_fechas_filtro(request)
        sucursal_id = self.get_sucursal_filtro(request)
        nombre_sucursal = self.get_nombre_sucursal(sucursal_id)

        qs = MovimientoInventario.objects.select_related(
            'id_producto', 'id_sucursal', 'id_sucursal_destino', 'id_almacen', 'id_almacen_destino', 'id_usuario'
        ).filter(fecha_movimiento__range=(fecha_desde, fecha_hasta)).order_by('-fecha_movimiento')

        if sucursal_id:
            qs = qs.filter(id_sucursal_id=sucursal_id)

        almacen_id = request.query_params.get('id_almacen')
        if almacen_id:
            qs = qs.filter(id_almacen_id=almacen_id)

        tipo = request.query_params.get('tipo_movimiento')
        if tipo:
            if tipo == 'Cambio de Almacén':
                qs = qs.filter(tipo_movimiento__startswith='Cambio de Almacén')
            else:
                qs = qs.filter(tipo_movimiento=tipo)

        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(id_producto__nombre_producto__icontains=search)
                | Q(id_producto__codigo_barras__icontains=search)
                | Q(motivo__icontains=search)
                | Q(referencia__icontains=search)
                | Q(id_usuario__nombre_apellido__icontains=search)
            )

        periodo_str = f"{timezone.localtime(fecha_desde).strftime('%d/%m/%Y')} - {timezone.localtime(fecha_hasta).strftime('%d/%m/%Y')}"
        return qs, nombre_sucursal, periodo_str


class ReporteInventarioExcelView(InventarioMovimientosBaseView):
    def get(self, request):
        qs, nombre_sucursal, periodo_str = self.get_movimientos_queryset(request)

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Kardex Inventario"

        styles = get_excel_styles()
        fill_hdr = PatternFill(start_color='0F766E', end_color='0F766E', fill_type='solid')
        apply_excel_banner(ws, 11, 'MULTICENTRO MATIAS — REPORTE DE MOVIMIENTOS DE INVENTARIO', nombre_sucursal, periodo_str, styles)

        headers = ['Fecha', 'Producto', 'Tipo Movimiento', 'Sucursal', 'Almacén', 'Almacén Destino/Origen', 'Cantidad', 'Stock Ant.', 'Stock Nuevo', 'Motivo / Referencia', 'Responsable']
        start_row = 4
        ws.row_dimensions[start_row].height = 22
        for c_idx, h in enumerate(headers, start=1):
            cell = ws.cell(row=start_row, column=c_idx, value=h)
            cell.font = styles['font_header']
            cell.fill = fill_hdr
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = styles['border']

        curr_row = start_row + 1
        for idx, m in enumerate(qs):
            motivo_txt = m.motivo if not m.referencia else f"{m.motivo} ({m.referencia})"
            row_data = [
                timezone.localtime(m.fecha_movimiento).strftime('%d/%m/%Y %H:%M'),
                m.id_producto.nombre_producto,
                m.tipo_movimiento,
                m.id_sucursal.nombre if m.id_sucursal else '-',
                m.id_almacen.nombre if m.id_almacen else '-',
                m.id_almacen_destino.nombre if m.id_almacen_destino else '-',
                m.cantidad,
                m.stock_anterior,
                m.stock_nuevo,
                motivo_txt,
                m.id_usuario.nombre_apellido if m.id_usuario else '-',
            ]
            for c_idx, val in enumerate(row_data, start=1):
                cell = ws.cell(row=curr_row, column=c_idx, value=val)
                cell.font = styles['font_regular']
                cell.border = styles['border']
                if idx % 2 == 1:
                    cell.fill = styles['fill_zebra']
                if c_idx in (7, 8, 9):
                    cell.alignment = Alignment(horizontal='center', vertical='center')
            curr_row += 1

        auto_fit_excel_columns(ws, 2, max(curr_row - 1, start_row), 11)

        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = f'attachment; filename=kardex_inventario_{timezone.localdate().strftime("%Y%m%d")}.xlsx'
        wb.save(response)
        return response


class ReporteInventarioPDFView(InventarioMovimientosBaseView):
    def get(self, request):
        qs, nombre_sucursal, periodo_str = self.get_movimientos_queryset(request)

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph(f"Reporte de Movimientos de Inventario ({periodo_str})", styles['Title']))
        elements.append(Paragraph(f"<b>Sucursal:</b> {nombre_sucursal}", styles['Normal']))
        elements.append(Spacer(1, 10))

        rows = [['Fecha', 'Producto', 'Tipo', 'Almacén', 'Cant.', 'Ant→Nvo', 'Motivo']]
        for m in qs[:120]:
            rows.append([
                timezone.localtime(m.fecha_movimiento).strftime('%d/%m %H:%M'),
                m.id_producto.nombre_producto[:22],
                m.tipo_movimiento[:18],
                m.id_almacen.nombre[:16] if m.id_almacen else (m.id_sucursal.nombre[:14] if m.id_sucursal else '-'),
                str(m.cantidad),
                f"{m.stock_anterior}->{m.stock_nuevo}",
                m.motivo[:26],
            ])

        table = Table(rows, colWidths=[65, 110, 85, 70, 35, 50, 115])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0f766e')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.grey),
            ('FONTSIZE', (0, 0), (-1, -1), 7.5),
        ]))
        elements.append(table)

        doc.build(elements)
        buffer.seek(0)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename=kardex_inventario_{timezone.localdate().strftime("%Y%m%d")}.pdf'
        return response
