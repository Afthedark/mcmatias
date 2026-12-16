from django.contrib.auth.hashers import make_password
from django.db import migrations


def crear_superadmin_si_no_existe(apps, schema_editor):
    Rol = apps.get_model('api', 'Rol')
    Sucursal = apps.get_model('api', 'Sucursal')
    Usuario = apps.get_model('api', 'Usuario')

    rol_super, _ = Rol.objects.get_or_create(
        numero_rol=1,
        defaults={'nombre_rol': 'Super Administrador'},
    )
    sucursal, _ = Sucursal.objects.get_or_create(
        nombre='Sucursal Central',
        defaults={'direccion': 'Oficina Matriz', 'activo': True},
    )

    if not Usuario.objects.filter(correo_electronico='admin@gmail.com').exists():
        Usuario.objects.create(
            correo_electronico='admin@gmail.com',
            nombre_apellido='Super Administrador',
            password=make_password('Admin1234!'),
            id_rol=rol_super,
            id_sucursal=sucursal,
            is_superuser=True,
            is_staff=True,
            activo=True,
        )


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0029_alter_inventario_unique_together'),
    ]

    operations = [
        migrations.RunPython(crear_superadmin_si_no_existe, migrations.RunPython.noop),
    ]
