# PyMySQL ya no es obligatorio al usar PostgreSQL; se mantiene opcional por compatibilidad.
try:
    import pymysql

    pymysql.install_as_MySQLdb()
    if not hasattr(pymysql, 'version_info'):
        pymysql.version_info = (2, 2, 7, 'final', 0)
    else:
        try:
            import MySQLdb
            MySQLdb.version_info = (2, 2, 7, 'final', 0)
        except ImportError:
            pass
except ImportError:
    pass
