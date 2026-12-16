from django.db import migrations


def crear_y_vincular_almacenes(apps, schema_editor):
    Sucursal = apps.get_model('api', 'Sucursal')
    Almacen = apps.get_model('api', 'Almacen')
    Inventario = apps.get_model('api', 'Inventario')
    MovimientoInventario = apps.get_model('api', 'MovimientoInventario')

    sucursal_to_almacen = {}
    for suc in Sucursal.objects.all():
        almacen, _ = Almacen.objects.get_or_create(
            nombre='Almacén Principal',
            id_sucursal=suc,
            defaults={
                'ubicacion': suc.direccion or 'Sucursal',
                'es_principal': True,
                'activo': True,
            },
        )
        sucursal_to_almacen[suc.id_sucursal] = almacen

    for inv in Inventario.objects.filter(id_almacen__isnull=True):
        alm = sucursal_to_almacen.get(inv.id_sucursal_id)
        if alm:
            inv.id_almacen = alm
            inv.save(update_fields=['id_almacen'])

    for mov in MovimientoInventario.objects.filter(id_almacen__isnull=True):
        alm = sucursal_to_almacen.get(mov.id_sucursal_id)
        if alm:
            mov.id_almacen = alm
            if mov.id_sucursal_destino_id and not mov.id_almacen_destino_id:
                mov.id_almacen_destino = sucursal_to_almacen.get(
                    mov.id_sucursal_destino_id
                )
            mov.save(update_fields=['id_almacen', 'id_almacen_destino'])


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0027_almacen_inventario_id_almacen_and_more'),
    ]

    operations = [
        migrations.RunPython(crear_y_vincular_almacenes, migrations.RunPython.noop),
    ]
