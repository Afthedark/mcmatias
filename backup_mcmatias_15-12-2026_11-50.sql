-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: mcmatias_prod_db
-- ------------------------------------------------------
-- Server version	8.0.46-0ubuntu0.24.04.6

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `auth_group`
--

DROP TABLE IF EXISTS `auth_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_group`
--

LOCK TABLES `auth_group` WRITE;
/*!40000 ALTER TABLE `auth_group` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_group_permissions`
--

DROP TABLE IF EXISTS `auth_group_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (`group_id`,`permission_id`),
  KEY `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_group_permissions`
--

LOCK TABLES `auth_group_permissions` WRITE;
/*!40000 ALTER TABLE `auth_group_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_group_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_permission`
--

DROP TABLE IF EXISTS `auth_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_permission` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type_id` int NOT NULL,
  `codename` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_permission_content_type_id_codename_01ab375a_uniq` (`content_type_id`,`codename`),
  CONSTRAINT `auth_permission_content_type_id_2f476e4b_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_permission`
--

LOCK TABLES `auth_permission` WRITE;
/*!40000 ALTER TABLE `auth_permission` DISABLE KEYS */;
INSERT INTO `auth_permission` VALUES (1,'Can add log entry',1,'add_logentry'),(2,'Can change log entry',1,'change_logentry'),(3,'Can delete log entry',1,'delete_logentry'),(4,'Can view log entry',1,'view_logentry'),(5,'Can add permission',3,'add_permission'),(6,'Can change permission',3,'change_permission'),(7,'Can delete permission',3,'delete_permission'),(8,'Can view permission',3,'view_permission'),(9,'Can add group',2,'add_group'),(10,'Can change group',2,'change_group'),(11,'Can delete group',2,'delete_group'),(12,'Can view group',2,'view_group'),(13,'Can add content type',4,'add_contenttype'),(14,'Can change content type',4,'change_contenttype'),(15,'Can delete content type',4,'delete_contenttype'),(16,'Can view content type',4,'view_contenttype'),(17,'Can add session',5,'add_session'),(18,'Can change session',5,'change_session'),(19,'Can delete session',5,'delete_session'),(20,'Can view session',5,'view_session'),(21,'Can add cliente',7,'add_cliente'),(22,'Can change cliente',7,'change_cliente'),(23,'Can delete cliente',7,'delete_cliente'),(24,'Can view cliente',7,'view_cliente'),(25,'Can add rol',11,'add_rol'),(26,'Can change rol',11,'change_rol'),(27,'Can delete rol',11,'delete_rol'),(28,'Can view rol',11,'view_rol'),(29,'Can add sucursal',13,'add_sucursal'),(30,'Can change sucursal',13,'change_sucursal'),(31,'Can delete sucursal',13,'delete_sucursal'),(32,'Can view sucursal',13,'view_sucursal'),(33,'Can add categoria',6,'add_categoria'),(34,'Can change categoria',6,'change_categoria'),(35,'Can delete categoria',6,'delete_categoria'),(36,'Can view categoria',6,'view_categoria'),(37,'Can add producto',10,'add_producto'),(38,'Can change producto',10,'change_producto'),(39,'Can delete producto',10,'delete_producto'),(40,'Can view producto',10,'view_producto'),(41,'Can add usuario',14,'add_usuario'),(42,'Can change usuario',14,'change_usuario'),(43,'Can delete usuario',14,'delete_usuario'),(44,'Can view usuario',14,'view_usuario'),(45,'Can add servicio tecnico',12,'add_serviciotecnico'),(46,'Can change servicio tecnico',12,'change_serviciotecnico'),(47,'Can delete servicio tecnico',12,'delete_serviciotecnico'),(48,'Can view servicio tecnico',12,'view_serviciotecnico'),(49,'Can add venta',15,'add_venta'),(50,'Can change venta',15,'change_venta'),(51,'Can delete venta',15,'delete_venta'),(52,'Can view venta',15,'view_venta'),(53,'Can add detalle venta',8,'add_detalleventa'),(54,'Can change detalle venta',8,'change_detalleventa'),(55,'Can delete detalle venta',8,'delete_detalleventa'),(56,'Can view detalle venta',8,'view_detalleventa'),(57,'Can add inventario',9,'add_inventario'),(58,'Can change inventario',9,'change_inventario'),(59,'Can delete inventario',9,'delete_inventario'),(60,'Can view inventario',9,'view_inventario');
/*!40000 ALTER TABLE `auth_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categorias`
--

DROP TABLE IF EXISTS `categorias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categorias` (
  `id_categoria` int NOT NULL AUTO_INCREMENT,
  `nombre_categoria` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `activo` tinyint(1) NOT NULL,
  PRIMARY KEY (`id_categoria`),
  UNIQUE KEY `categorias_nombre_categoria_tipo_75baa888_uniq` (`nombre_categoria`,`tipo`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categorias`
--

LOCK TABLES `categorias` WRITE;
/*!40000 ALTER TABLE `categorias` DISABLE KEYS */;
INSERT INTO `categorias` VALUES (1,'Hardware Celular','servicio',1),(2,'Impresora manteniento','servicio',1),(3,'Celular','producto',1);
/*!40000 ALTER TABLE `categorias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clientes`
--

DROP TABLE IF EXISTS `clientes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clientes` (
  `id_cliente` int NOT NULL AUTO_INCREMENT,
  `nombre_apellido` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cedula_identidad` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `celular` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `correo_electronico` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `direccion` longtext COLLATE utf8mb4_unicode_ci,
  `fecha_registro` datetime(6) NOT NULL,
  `activo` tinyint(1) NOT NULL,
  `otro_numero_celular` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_cliente`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clientes`
--

LOCK TABLES `clientes` WRITE;
/*!40000 ALTER TABLE `clientes` DISABLE KEYS */;
INSERT INTO `clientes` VALUES (1,'luis tito','','75927044','','','2026-01-29 01:56:54.966435',0,''),(2,'luis garey','','75927044','','','2026-01-30 03:26:47.472908',1,''),(3,'jonathan chacon','884465874','7734856',NULL,NULL,'2026-12-01 15:42:18.532443',1,'');
/*!40000 ALTER TABLE `clientes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `detalle_venta`
--

DROP TABLE IF EXISTS `detalle_venta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `detalle_venta` (
  `id_detalle_venta` int NOT NULL AUTO_INCREMENT,
  `cantidad` int NOT NULL,
  `precio_venta` decimal(10,2) NOT NULL,
  `id_producto` int NOT NULL,
  `id_venta` int NOT NULL,
  `costo_unitario` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_detalle_venta`),
  KEY `detalle_venta_id_producto_998ddd77_fk_productos_id_producto` (`id_producto`),
  KEY `detalle_venta_id_venta_89bd49dc_fk_ventas_id_venta` (`id_venta`),
  CONSTRAINT `detalle_venta_id_producto_998ddd77_fk_productos_id_producto` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`),
  CONSTRAINT `detalle_venta_id_venta_89bd49dc_fk_ventas_id_venta` FOREIGN KEY (`id_venta`) REFERENCES `ventas` (`id_venta`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `detalle_venta`
--

LOCK TABLES `detalle_venta` WRITE;
/*!40000 ALTER TABLE `detalle_venta` DISABLE KEYS */;
/*!40000 ALTER TABLE `detalle_venta` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_admin_log`
--

DROP TABLE IF EXISTS `django_admin_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_admin_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action_time` datetime(6) NOT NULL,
  `object_id` longtext COLLATE utf8mb4_unicode_ci,
  `object_repr` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action_flag` smallint unsigned NOT NULL,
  `change_message` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type_id` int DEFAULT NULL,
  `user_id` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (`content_type_id`),
  KEY `django_admin_log_user_id_c564eba6_fk_usuarios_id_usuario` (`user_id`),
  CONSTRAINT `django_admin_log_content_type_id_c4bce8eb_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`),
  CONSTRAINT `django_admin_log_user_id_c564eba6_fk_usuarios_id_usuario` FOREIGN KEY (`user_id`) REFERENCES `usuarios` (`id_usuario`),
  CONSTRAINT `django_admin_log_chk_1` CHECK ((`action_flag` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_admin_log`
--

LOCK TABLES `django_admin_log` WRITE;
/*!40000 ALTER TABLE `django_admin_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `django_admin_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_content_type`
--

DROP TABLE IF EXISTS `django_content_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_content_type` (
  `id` int NOT NULL AUTO_INCREMENT,
  `app_label` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `django_content_type_app_label_model_76bd3d3b_uniq` (`app_label`,`model`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_content_type`
--

LOCK TABLES `django_content_type` WRITE;
/*!40000 ALTER TABLE `django_content_type` DISABLE KEYS */;
INSERT INTO `django_content_type` VALUES (1,'admin','logentry'),(6,'api','categoria'),(7,'api','cliente'),(8,'api','detalleventa'),(9,'api','inventario'),(10,'api','producto'),(11,'api','rol'),(12,'api','serviciotecnico'),(13,'api','sucursal'),(14,'api','usuario'),(15,'api','venta'),(2,'auth','group'),(3,'auth','permission'),(4,'contenttypes','contenttype'),(5,'sessions','session');
/*!40000 ALTER TABLE `django_content_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_migrations`
--

DROP TABLE IF EXISTS `django_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_migrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `app` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `applied` datetime(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_migrations`
--

LOCK TABLES `django_migrations` WRITE;
/*!40000 ALTER TABLE `django_migrations` DISABLE KEYS */;
INSERT INTO `django_migrations` VALUES (1,'contenttypes','0001_initial','2026-01-28 22:01:18.767793'),(2,'contenttypes','0002_remove_content_type_name','2026-01-28 22:01:18.931633'),(3,'auth','0001_initial','2026-01-28 22:01:19.431037'),(4,'auth','0002_alter_permission_name_max_length','2026-01-28 22:01:19.546454'),(5,'auth','0003_alter_user_email_max_length','2026-01-28 22:01:19.565770'),(6,'auth','0004_alter_user_username_opts','2026-01-28 22:01:19.580393'),(7,'auth','0005_alter_user_last_login_null','2026-01-28 22:01:19.597271'),(8,'auth','0006_require_contenttypes_0002','2026-01-28 22:01:19.603018'),(9,'auth','0007_alter_validators_add_error_messages','2026-01-28 22:01:19.613482'),(10,'auth','0008_alter_user_username_max_length','2026-01-28 22:01:19.624854'),(11,'auth','0009_alter_user_last_name_max_length','2026-01-28 22:01:19.636388'),(12,'auth','0010_alter_group_name_max_length','2026-01-28 22:01:19.664984'),(13,'auth','0011_update_proxy_permissions','2026-01-28 22:01:19.682558'),(14,'auth','0012_alter_user_first_name_max_length','2026-01-28 22:01:19.697538'),(15,'api','0001_initial','2026-01-28 22:01:22.645512'),(16,'admin','0001_initial','2026-01-28 22:01:22.909899'),(17,'admin','0002_logentry_remove_auto_add','2026-01-28 22:01:22.925479'),(18,'admin','0003_logentry_add_action_flag_choices','2026-01-28 22:01:22.944184'),(19,'api','0002_alter_producto_foto_producto_and_more','2026-01-28 22:01:23.482470'),(20,'api','0003_venta_tipo_pago','2026-01-28 22:01:23.582508'),(21,'api','0004_rol_numero_rol','2026-01-28 22:01:23.663968'),(22,'api','0005_venta_id_sucursal','2026-01-28 22:01:23.779375'),(23,'api','0006_initial_data','2026-01-28 22:01:23.816079'),(24,'api','0007_venta_estado_venta_fecha_anulacion_and_more','2026-01-28 22:01:24.147394'),(25,'api','0008_serviciotecnico_costo_estimado_and_more','2026-01-28 22:01:24.544405'),(26,'api','0009_remove_serviciotecnico_telefono_contacto','2026-01-28 22:01:24.650830'),(27,'api','0010_cliente_activo_alter_serviciotecnico_estado','2026-01-28 22:01:24.771823'),(28,'api','0011_categoria_activo','2026-01-28 22:01:24.998027'),(29,'api','0012_producto_activo','2026-01-28 22:01:25.220123'),(30,'api','0013_serviciotecnico_fecha_entrega_and_more','2026-01-28 22:01:25.536389'),(31,'api','0014_cliente_otro_numero_celular','2026-01-28 22:01:25.606822'),(32,'api','0015_sucursal_numero_cel1_sucursal_numero_cel2','2026-01-28 22:01:25.692914'),(33,'api','0016_serviciotecnico_adelanto_serviciotecnico_saldo','2026-01-28 22:01:25.879364'),(34,'sessions','0001_initial','2026-01-28 22:01:25.926186'),(35,'api','0017_serviciotecnico_fecha_anulacion_and_more','2026-01-31 00:30:05.378641'),(36,'api','0018_producto_precio_compra','2026-02-02 13:34:42.332947'),(37,'api','0019_detalleventa_costo_unitario','2026-02-02 13:34:42.478036');
/*!40000 ALTER TABLE `django_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_session`
--

DROP TABLE IF EXISTS `django_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_session` (
  `session_key` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `session_data` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expire_date` datetime(6) NOT NULL,
  PRIMARY KEY (`session_key`),
  KEY `django_session_expire_date_a5c62663` (`expire_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_session`
--

LOCK TABLES `django_session` WRITE;
/*!40000 ALTER TABLE `django_session` DISABLE KEYS */;
/*!40000 ALTER TABLE `django_session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventario`
--

DROP TABLE IF EXISTS `inventario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventario` (
  `id_inventario` int NOT NULL AUTO_INCREMENT,
  `cantidad` int NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `id_producto` int NOT NULL,
  `id_sucursal` int NOT NULL,
  PRIMARY KEY (`id_inventario`),
  UNIQUE KEY `inventario_id_producto_id_sucursal_1fba8b0f_uniq` (`id_producto`,`id_sucursal`),
  KEY `inventario_id_sucursal_e87cad44_fk_sucursales_id_sucursal` (`id_sucursal`),
  CONSTRAINT `inventario_id_producto_953f1946_fk_productos_id_producto` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`),
  CONSTRAINT `inventario_id_sucursal_e87cad44_fk_sucursales_id_sucursal` FOREIGN KEY (`id_sucursal`) REFERENCES `sucursales` (`id_sucursal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventario`
--

LOCK TABLES `inventario` WRITE;
/*!40000 ALTER TABLE `inventario` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `productos`
--

DROP TABLE IF EXISTS `productos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `productos` (
  `id_producto` int NOT NULL AUTO_INCREMENT,
  `nombre_producto` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` longtext COLLATE utf8mb4_unicode_ci,
  `codigo_barras` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `foto_producto` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `id_categoria` int DEFAULT NULL,
  `activo` tinyint(1) NOT NULL,
  `precio_compra` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_producto`),
  UNIQUE KEY `codigo_barras` (`codigo_barras`),
  KEY `productos_id_categoria_6ba52eae_fk_categorias_id_categoria` (`id_categoria`),
  CONSTRAINT `productos_id_categoria_6ba52eae_fk_categorias_id_categoria` FOREIGN KEY (`id_categoria`) REFERENCES `categorias` (`id_categoria`)
) ENGINE=InnoDB AUTO_INCREMENT=92 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `productos`
--

LOCK TABLES `productos` WRITE;
/*!40000 ALTER TABLE `productos` DISABLE KEYS */;
INSERT INTO `productos` VALUES (1,'iphone 14','',NULL,600.00,'','2026-01-29 02:43:13.402536','2026-01-29 16:33:21.807682',3,0,0.00),(2,'test1','',NULL,23.00,'','2026-01-29 16:32:13.270336','2026-01-29 16:33:37.861468',3,0,0.00),(3,'cable ewtto tipo c','',NULL,20.00,'','2026-02-19 19:45:56.880946','2026-02-19 19:45:56.881053',3,1,6.00),(4,'Cable Lelong metalico tipo c','',NULL,30.00,'','2026-02-19 19:47:51.648103','2026-02-19 19:47:51.648185',3,1,15.00),(5,'Cargador DemgeL Tipo C','',NULL,40.00,'','2026-02-19 19:49:14.586976','2026-02-19 19:51:26.530986',3,1,15.00),(6,'Cargador Samsung Tipo C','',NULL,50.00,'','2026-02-19 19:49:51.905491','2026-02-19 19:49:51.905544',3,1,20.00),(7,'Cargador Xiaomi 67W Tipo C','',NULL,80.00,'','2026-02-19 19:50:43.852897','2026-02-19 19:50:43.852963',3,1,35.00),(8,'Cargador Tecno Tipo C','',NULL,75.00,'','2026-02-19 19:53:20.379982','2026-02-19 19:53:20.380030',3,1,40.00),(9,'Cargador Para Auto Tipo C','',NULL,48.00,'','2026-02-19 19:54:22.693435','2026-02-19 19:54:22.693472',3,1,17.00),(10,'Cargador Para Auto Tipo C','',NULL,48.00,'','2026-02-19 19:54:22.933634','2026-12-15 15:54:31.521579',3,1,17.00),(11,'Cabezal De Carga Rapida Lelong Para Auto','',NULL,48.00,'','2026-02-19 19:56:18.814937','2026-02-19 19:56:30.500283',3,1,20.00),(12,'Cabezal Lelong','',NULL,38.00,'','2026-02-19 19:57:08.396830','2026-02-19 19:57:08.396894',3,1,17.00),(13,'Cable Lelong v8','',NULL,15.00,'','2026-02-19 19:57:54.064330','2026-02-19 19:57:54.064364',3,1,6.00),(14,'Cable Lelong v8','',NULL,15.00,'','2026-02-19 19:57:54.301476','2026-02-19 19:57:54.301505',3,1,6.00),(15,'Cable Lelong Metalico v8','',NULL,30.00,'','2026-02-19 19:58:34.454778','2026-02-19 19:58:34.454822',3,1,15.00),(16,'Cargador Gerlax v8','',NULL,25.00,'','2026-02-19 19:59:34.902314','2026-02-19 19:59:34.902341',3,1,10.00),(17,'Cargador Unido Ewtto v8','',NULL,30.00,'','2026-02-19 20:01:39.802866','2026-02-19 20:01:39.802897',3,1,12.00),(18,'Cargador Ewtto v8','',NULL,30.00,'','2026-02-19 20:02:30.810798','2026-02-19 20:02:30.810864',3,1,12.00),(19,'Cargador Cafini','',NULL,35.00,'','2026-02-19 20:03:21.802273','2026-02-19 20:03:21.802309',3,1,17.00),(20,'Cargador Samsung Carga Rapida v8','',NULL,60.00,'','2026-02-19 20:04:09.881131','2026-02-19 20:04:09.881197',3,1,30.00),(21,'Cargador Samsung Carga Rapida 35w Tipo C','',NULL,95.00,'','2026-02-19 20:06:20.229026','2026-02-19 20:06:20.229084',NULL,1,45.00),(22,'Cable de C a C SUPER FAST','',NULL,30.00,'','2026-02-19 20:09:07.083958','2026-02-19 20:09:07.084040',3,1,12.00),(23,'CABLE DE C A C 60W','',NULL,35.00,'','2026-02-19 20:10:06.708837','2026-02-19 20:10:06.708935',3,1,15.00),(24,'CABEZAL GERLAX ENTRADA C','',NULL,45.00,'','2026-02-19 20:10:53.508232','2026-02-19 20:10:53.508271',3,1,20.00),(25,'ADAPTADOR WIFI KNUP','',NULL,55.00,'','2026-02-19 20:11:47.733133','2026-02-19 20:11:47.733195',3,1,25.00),(26,'ADAPTADOR WIFI KNUP','',NULL,55.00,'','2026-02-19 20:11:48.365617','2026-02-19 20:11:48.365674',3,1,25.00),(27,'CABLE AUXILIAR EWTTO','',NULL,20.00,'','2026-02-19 20:12:22.056186','2026-02-19 20:12:22.056215',3,1,6.00),(28,'CABLE EWTTO PARA IPHONE','',NULL,25.00,'','2026-02-19 20:14:09.924163','2026-02-19 20:14:09.924199',3,1,10.00),(29,'CARGADOR CARGA RAPIDA PARA IPHONE','',NULL,120.00,'','2026-02-19 20:16:02.616327','2026-02-19 20:16:02.616373',3,1,60.00),(30,'LECTOR DE MEMORIA','',NULL,10.00,'','2026-02-19 20:17:22.898429','2026-02-19 20:17:22.898468',3,1,3.00),(31,'MOUSE HP INALAMBRICO','',NULL,90.00,'','2026-02-19 20:19:33.109276','2026-02-19 20:19:33.109315',3,1,40.00),(32,'cable usb a iphone','',NULL,40.00,'','2026-02-27 19:11:31.133451','2026-02-27 19:11:31.133576',3,1,17.00),(33,'CABLE C A IPHONE','',NULL,50.00,'','2026-02-27 19:11:59.521929','2026-02-27 19:11:59.522009',3,1,18.00),(34,'PENDRIVE HP 8GB','',NULL,85.00,'','2026-02-27 19:13:10.374419','2026-02-27 19:14:05.316410',NULL,1,38.00),(35,'PENDRIVE HP 16GB','',NULL,95.00,'','2026-02-27 19:14:25.747008','2026-02-27 19:14:25.747053',NULL,1,45.00),(36,'PENDRIVE HP 32GB','',NULL,125.00,'','2026-02-27 19:14:55.022403','2026-02-27 19:14:55.022435',NULL,1,60.00),(37,'MEMORIA KINGSTON DE 8GB','',NULL,85.00,'','2026-02-27 19:16:00.296919','2026-02-27 19:16:00.296951',NULL,1,38.00),(38,'MEMORIA KINGSTON DE 16GB','',NULL,95.00,'','2026-02-27 19:17:15.120147','2026-02-27 19:17:15.120189',NULL,1,45.00),(39,'MEMORIA KINGSTON DE 32GB','',NULL,125.00,'','2026-02-27 19:17:42.188537','2026-02-27 19:17:42.188598',NULL,1,60.00),(40,'MEMORIA KINGSTON DE 64GB','',NULL,155.00,'','2026-02-27 19:18:21.288122','2026-02-27 19:18:21.288226',NULL,1,75.00),(41,'PENDRIVE KINGSTON 64GB','',NULL,175.00,'','2026-02-27 19:19:39.433311','2026-02-27 19:19:39.433373',NULL,1,85.00),(42,'PENDRIVE KINGSTON 64GB','',NULL,175.00,'','2026-02-27 19:19:39.725077','2026-02-27 19:19:39.725122',NULL,1,85.00),(43,'PENDRIVE KINGSTON 64GB','',NULL,175.00,'','2026-02-27 19:19:40.018317','2026-02-27 19:19:40.018393',NULL,1,85.00),(44,'PENDRIVE KINGSTON 64GB','',NULL,175.00,'','2026-02-27 19:19:40.086204','2026-02-27 19:19:40.086239',NULL,1,85.00),(45,'USB BLUETOOTH EYF','',NULL,50.00,'','2026-02-27 19:20:59.170465','2026-02-27 19:20:59.170491',NULL,1,25.00),(46,'AUDIFONOS EWTTO','',NULL,12.00,'','2026-02-27 19:22:01.998716','2026-02-27 19:22:01.998930',NULL,1,6.00),(47,'AUDIFONOS EXTRABASS','',NULL,20.00,'','2026-02-27 19:22:37.909796','2026-02-27 19:22:37.909889',NULL,1,8.00),(48,'CABLE AUXILIAR LELONG','',NULL,15.00,'','2026-02-27 19:23:57.433711','2026-02-27 19:23:57.433750',NULL,1,6.00),(49,'CABLE DVD LELONG','',NULL,20.00,'','2026-02-27 19:24:28.855250','2026-02-27 19:24:28.855293',NULL,1,8.00),(50,'CABLE RCA','',NULL,20.00,'','2026-02-27 19:26:32.431705','2026-02-27 19:26:32.431741',NULL,1,8.00),(51,'MOUSE INALAMBRICO MICROKINGDOM','',NULL,95.00,'','2026-02-27 19:32:28.986934','2026-02-27 19:32:28.986975',NULL,1,40.00),(52,'MOUSE HP INALAMBRICO','',NULL,120.00,'','2026-02-27 19:33:12.652023','2026-02-27 19:33:12.652052',NULL,1,60.00),(53,'MOUSE INALAMBRICO GENIUS','',NULL,120.00,'','2026-02-27 19:33:46.359719','2026-02-27 19:33:46.359758',NULL,1,60.00),(54,'SOPORTE PARA AUTO MOUNT HOLDER','',NULL,45.00,'','2026-02-27 19:34:52.729839','2026-02-27 19:34:52.729925',NULL,1,20.00),(55,'ENCHUFE MAS USB EYF','',NULL,150.00,'','2026-02-27 19:35:43.991147','2026-02-27 19:35:43.991266',NULL,1,75.00),(56,'AUDIFONOS MASTER G','',NULL,150.00,'','2026-02-27 19:36:14.605122','2026-02-27 19:36:14.605179',NULL,1,70.00),(57,'MOUSE KNUP','',NULL,40.00,'','2026-02-27 19:37:24.194076','2026-02-27 19:37:24.194147',NULL,1,15.00),(58,'MOUSE KNUP LED','',NULL,60.00,'','2026-02-27 19:37:55.707097','2026-02-27 19:37:55.707180',NULL,1,30.00),(59,'MOUSE SMART Y M','',NULL,75.00,'','2026-02-27 19:38:35.381334','2026-02-27 19:38:35.381423',NULL,1,35.00),(60,'MOUSE HP CON  CABLE','',NULL,95.00,'','2026-02-27 19:41:38.741752','2026-02-27 19:41:38.741818',NULL,1,40.00),(61,'SOPORTE DE AUTO TOMATE','',NULL,50.00,'','2026-02-27 19:42:29.093838','2026-02-27 19:42:29.093882',NULL,1,25.00),(62,'SOPORTE DE MOTO','',NULL,85.00,'','2026-02-27 19:43:28.204750','2026-02-27 19:43:28.204780',NULL,1,40.00),(63,'SOPORTE DE AUTO UNIVERSAL CLIP','',NULL,45.00,'','2026-02-27 19:44:03.241717','2026-02-27 19:50:12.328052',NULL,1,20.00),(64,'SOPORTE DE BICI BIKE','',NULL,40.00,'','2026-02-27 19:44:47.303601','2026-02-27 19:44:47.303641',NULL,1,20.00),(65,'AUDIFONOS INALAMBRICOS DAMIX','',NULL,105.00,'','2026-02-27 19:45:24.750815','2026-02-27 19:45:24.750887',3,1,50.00),(66,'AUDIFONOS INALAMBRICOS ULTRA PODS','',NULL,145.00,'','2026-02-27 19:46:48.046087','2026-02-27 19:49:05.187936',3,1,75.00),(67,'AUDIFONOS INALAMBRICOS TWS F9','',NULL,105.00,'','2026-02-27 19:47:41.863727','2026-02-27 19:49:12.668780',3,1,50.00),(68,'AUDIFONOS INALAMBRICOS TITAN MJ-11','',NULL,135.00,'','2026-02-27 19:48:20.395045','2026-02-27 19:51:11.746230',3,1,70.00),(69,'AUDIFONOS INALAMBRICOS MI','',NULL,120.00,'','2026-02-27 19:48:52.873741','2026-02-27 19:49:27.563070',3,1,60.00),(70,'AUDIFONOS INALAMBRICOS TITAN MJ-39','',NULL,115.00,'','2026-02-27 19:52:10.256313','2026-02-27 19:52:10.256346',NULL,1,60.00),(71,'PARLANTE EWTTO','',NULL,125.00,'','2026-02-27 19:53:33.009461','2026-02-27 19:53:33.009505',NULL,1,60.00),(72,'PARLANTE MINI EWTTO','',NULL,90.00,'','2026-02-27 19:54:36.787890','2026-02-27 19:54:36.787923',NULL,1,45.00),(73,'PARLANTE EYF MINI','',NULL,190.00,'','2026-02-27 19:55:25.390041','2026-02-27 19:55:25.390081',NULL,1,90.00),(74,'CARGADOR PORTATIL EWTTO 15000 mAh','',NULL,150.00,'','2026-02-27 19:57:05.937994','2026-02-27 19:57:05.938031',NULL,1,70.00),(75,'CARGADOR PORTATIL DEMGEL 25000 mAh','',NULL,185.00,'','2026-02-27 19:58:01.419670','2026-02-27 19:58:01.419707',NULL,1,95.00),(76,'AUDIFONOS A CABLE RT','',NULL,50.00,'','2026-02-27 20:00:30.760462','2026-02-27 20:00:30.760602',NULL,1,25.00),(77,'AUDIFONOS INALAMBRICOS WIRELESS','',NULL,165.00,'','2026-02-27 20:02:35.035426','2026-02-27 20:02:35.035540',NULL,1,80.00),(78,'AUDIFONOS ROWELL','',NULL,135.00,'','2026-02-27 20:03:54.483721','2026-02-27 20:03:54.483789',NULL,1,65.00),(79,'AUDIFONOS ROWELL RW-A6','',NULL,125.00,'','2026-02-27 20:04:31.401717','2026-02-27 20:04:31.401773',NULL,1,60.00),(80,'AUDIFONOS FENIX','',NULL,160.00,'','2026-02-27 20:05:20.937840','2026-02-27 20:05:20.937873',NULL,1,80.00),(81,'CAMARA WEB SUDSTAR','',NULL,180.00,'','2026-02-27 20:06:29.808639','2026-02-27 20:06:29.808665',NULL,1,90.00),(82,'SOPORTE DE MOTO EWTTO','',NULL,40.00,'','2026-02-27 20:07:03.457043','2026-02-27 20:07:03.457098',NULL,1,20.00),(83,'CARGADOR INALAMBRICO KKM','',NULL,220.00,'','2026-02-27 20:08:54.270941','2026-02-27 20:08:54.270972',NULL,1,110.00),(84,'TECLADO ROWELL','',NULL,195.00,'','2026-02-27 20:11:13.786635','2026-02-27 20:11:27.690390',NULL,1,90.00),(85,'MOUSE PAD HUNTER','',NULL,35.00,'','2026-02-27 20:12:30.593998','2026-02-27 20:12:30.594024',NULL,1,15.00),(86,'ANTENA KLEBER','',NULL,30.00,'','2026-02-27 20:14:09.374310','2026-02-27 20:14:09.374352',NULL,1,15.00),(87,'ANTENA SIMPLE','',NULL,15.00,'','2026-02-27 20:14:48.274995','2026-02-27 20:14:48.275023',NULL,1,7.00),(88,'ANTENA HD','',NULL,70.00,'','2026-02-27 20:16:52.955067','2026-02-27 20:16:52.955109',NULL,1,35.00),(89,'SOPORTE DE AUTO LELONG','',NULL,48.00,'','2026-02-27 20:17:50.405086','2026-02-27 20:17:50.405158',NULL,1,20.00),(90,'RELOJ INTELIGENTE DEMGEL','',NULL,180.00,'','2026-02-27 20:18:25.715900','2026-02-27 20:18:25.715933',NULL,1,90.00),(91,'hh','hh','00089',20.00,'','2026-12-01 15:32:03.188032','2026-12-01 15:32:03.188244',3,1,10.00);
/*!40000 ALTER TABLE `productos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id_rol` int NOT NULL AUTO_INCREMENT,
  `nombre_rol` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `numero_rol` int DEFAULT NULL,
  PRIMARY KEY (`id_rol`),
  UNIQUE KEY `nombre_rol` (`nombre_rol`),
  UNIQUE KEY `numero_rol` (`numero_rol`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'Super Administrador',1),(2,'Administrador',2),(3,'Técnico',3),(4,'Cajero',4),(5,'Técnico y Cajero',5);
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `servicios_tecnicos`
--

DROP TABLE IF EXISTS `servicios_tecnicos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `servicios_tecnicos` (
  `id_servicio` int NOT NULL AUTO_INCREMENT,
  `numero_servicio` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `descripcion_problema` longtext COLLATE utf8mb4_unicode_ci,
  `fecha_inicio` datetime(6) NOT NULL,
  `estado` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `foto_1` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_2` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_3` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `id_categoria` int DEFAULT NULL,
  `id_cliente` int NOT NULL,
  `id_usuario` int NOT NULL,
  `id_sucursal` int NOT NULL,
  `costo_estimado` decimal(10,2) DEFAULT NULL,
  `marca_dispositivo` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `modelo_dispositivo` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_entrega` datetime(6) DEFAULT NULL,
  `id_tecnico_asignado` int DEFAULT NULL,
  `adelanto` decimal(10,2) DEFAULT NULL,
  `saldo` decimal(10,2) DEFAULT NULL,
  `fecha_anulacion` datetime(6) DEFAULT NULL,
  `motivo_anulacion` longtext COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id_servicio`),
  UNIQUE KEY `numero_servicio` (`numero_servicio`),
  KEY `servicios_tecnicos_id_categoria_161d5907_fk_categoria` (`id_categoria`),
  KEY `servicios_tecnicos_id_cliente_aed216a1_fk_clientes_id_cliente` (`id_cliente`),
  KEY `servicios_tecnicos_id_usuario_2d3d2032_fk_usuarios_id_usuario` (`id_usuario`),
  KEY `servicios_tecnicos_id_sucursal_bb49e26d_fk_sucursale` (`id_sucursal`),
  KEY `servicios_tecnicos_id_tecnico_asignado_4ff1b5e3_fk_usuarios_` (`id_tecnico_asignado`),
  CONSTRAINT `servicios_tecnicos_id_categoria_161d5907_fk_categoria` FOREIGN KEY (`id_categoria`) REFERENCES `categorias` (`id_categoria`),
  CONSTRAINT `servicios_tecnicos_id_cliente_aed216a1_fk_clientes_id_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`),
  CONSTRAINT `servicios_tecnicos_id_sucursal_bb49e26d_fk_sucursale` FOREIGN KEY (`id_sucursal`) REFERENCES `sucursales` (`id_sucursal`),
  CONSTRAINT `servicios_tecnicos_id_tecnico_asignado_4ff1b5e3_fk_usuarios_` FOREIGN KEY (`id_tecnico_asignado`) REFERENCES `usuarios` (`id_usuario`),
  CONSTRAINT `servicios_tecnicos_id_usuario_2d3d2032_fk_usuarios_id_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `servicios_tecnicos`
--

LOCK TABLES `servicios_tecnicos` WRITE;
/*!40000 ALTER TABLE `servicios_tecnicos` DISABLE KEYS */;
INSERT INTO `servicios_tecnicos` VALUES (1,'ST-2026-00001','Pantalla rota','2026-01-29 01:59:18.035745','En Reparación','uploads/images/broken-iphone-14-pro-max-back-glass-broken-v0-s42xg81qyjuc1.webp','uploads/images/bonais1.jpg','uploads/images/images.jpg','2026-01-29 01:59:18.035912','2026-01-31 01:54:10.327298',1,1,5,2,500.00,'apple','iphone 14',NULL,5,100.00,400.00,NULL,NULL),(2,'ST-2026-00002','solicitan poner todo original','2026-12-01 15:57:37.460478','En Reparación','','','','2026-12-01 15:57:37.460582','2026-12-01 15:57:37.460601',NULL,3,6,1,120.00,'hp','siemen',NULL,NULL,19.00,101.00,NULL,NULL);
/*!40000 ALTER TABLE `servicios_tecnicos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sucursales`
--

DROP TABLE IF EXISTS `sucursales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sucursales` (
  `id_sucursal` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `direccion` longtext COLLATE utf8mb4_unicode_ci,
  `activo` tinyint(1) NOT NULL,
  `numero_cel1` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `numero_cel2` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_sucursal`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sucursales`
--

LOCK TABLES `sucursales` WRITE;
/*!40000 ALTER TABLE `sucursales` DISABLE KEYS */;
INSERT INTO `sucursales` VALUES (1,'Sucursal Central','Oficina Matriz',1,'69454527','68941436'),(2,'Sucursal de pruebas','Av. Ayacucho entre juan de la rosa',1,'12345678','32165498');
/*!40000 ALTER TABLE `sucursales` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `password` varchar(128) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_login` datetime(6) DEFAULT NULL,
  `is_superuser` tinyint(1) NOT NULL,
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `nombre_apellido` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `correo_electronico` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `activo` tinyint(1) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_staff` tinyint(1) NOT NULL,
  `id_rol` int NOT NULL,
  `id_sucursal` int NOT NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `correo_electronico` (`correo_electronico`),
  KEY `usuarios_id_rol_af950121_fk_roles_id_rol` (`id_rol`),
  KEY `usuarios_id_sucursal_2604f3d9_fk_sucursales_id_sucursal` (`id_sucursal`),
  CONSTRAINT `usuarios_id_rol_af950121_fk_roles_id_rol` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`),
  CONSTRAINT `usuarios_id_sucursal_2604f3d9_fk_sucursales_id_sucursal` FOREIGN KEY (`id_sucursal`) REFERENCES `sucursales` (`id_sucursal`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES ('pbkdf2_sha256$1200000$SwWPBr4R0UTPEZItO3UWml$QLDIxIxF88Zmbjym0cND1jk5Dcmeg3K+0sOldcgXQGk=',NULL,1,1,'luis tito','admin@gmail.com',1,'2026-01-28 22:02:07.893856','2026-01-28 22:02:07.902512',1,1,1),('pbkdf2_sha256$1200000$5j3tJ3Vt5MFjP8KIVruV7y$XMluXk0DqIDU2GSOUb3cdSKWs6ukwUSBqLOPtDKhL84=',NULL,0,2,'soporte_sistema','soporte_matias@gmail.com',1,'2026-01-29 01:41:40.566775','2026-02-02 13:47:08.157128',0,2,1),('pbkdf2_sha256$1200000$RGcpfTcxHGBtmSUqfazGlY$G1ieutQQ/oamIFaNT9g95RteKUXO5o0Ett2gUucNSUA=',NULL,0,3,'sebastian camargo tito','streamsvirales200@gmail.com',1,'2026-01-29 01:43:02.553901','2026-02-02 13:49:43.312228',0,5,1),('pbkdf2_sha256$1200000$9pvpkEngEVsi2VY0Ft4Dpg$ghaS0FqUiDac4PYZDJ4B+5xZ4gYkrzxiQ+Evm9t+2I8=',NULL,0,4,'soporte sistema','admin2@gmail.com',1,'2026-01-29 01:55:28.674358','2026-01-29 16:13:40.552397',0,2,2),('pbkdf2_sha256$1200000$cHPRHA5xtbqlV5Momk2fS3$lKI/PNKUdZXFv8Vn3yCEAG+GndhD4UX+H6W23AA3Xy4=',NULL,0,5,'tc2','tc2@gmail.com',1,'2026-01-29 01:56:16.715722','2026-01-29 02:06:02.363601',0,5,2),('pbkdf2_sha256$1200000$HPpWuDfzIzII7tEX8zT9Cn$3nG+1W0qoyDn40i/4vrOBDqKt0b50kjaJ5WQnMl4P+w=',NULL,0,6,'David choque','david@gmail.com',1,'2026-01-31 21:11:52.671431','2026-02-02 13:39:15.854831',0,2,1),('pbkdf2_sha256$1200000$jmgyES0TbzF9LPapiHxyKa$D+RZ197cNScIB0lURHL3xOeUQP2tPVb0JKVgCNwI5a8=',NULL,0,7,'Jimena','jimena@gmail.com',1,'2026-02-02 13:47:48.004333','2026-02-02 13:47:48.004385',0,2,1),('pbkdf2_sha256$1200000$JKkD0tZ39RHpin4RXlgaKi$khDjB6E5QC6PyWTrwMKpYkf6m8g6Bl+Q5lF4yCBon0I=',NULL,0,8,'daniel','daniel@gmail.com',1,'2026-02-02 13:48:20.395665','2026-02-02 13:48:20.395704',0,5,1),('pbkdf2_sha256$1200000$VBqG4hayKNMGGThv3FaKgm$wxnxbghb0SeV6EWPtEcCG8QdlTa5avn9Wxnm3GKe/pY=',NULL,0,9,'Edson','edson@gmail.com',1,'2026-02-02 13:48:49.280751','2026-02-02 13:48:49.280793',0,5,1),('pbkdf2_sha256$1200000$oyAeKawhcFqVrWKQfnNb2j$m6/DEeql/85GFb5aDKblKTSwYCqv9GG8W6TBE9s4dAw=',NULL,0,10,'Matias','matias@gmail.com',1,'2026-02-02 13:49:26.876734','2026-02-02 13:49:26.876806',0,5,1);
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios_groups`
--

DROP TABLE IF EXISTS `usuarios_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios_groups` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `group_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuarios_groups_usuario_id_group_id_a66c5ef3_uniq` (`usuario_id`,`group_id`),
  KEY `usuarios_groups_group_id_18c61092_fk_auth_group_id` (`group_id`),
  CONSTRAINT `usuarios_groups_group_id_18c61092_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`),
  CONSTRAINT `usuarios_groups_usuario_id_1132ca50_fk_usuarios_id_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios_groups`
--

LOCK TABLES `usuarios_groups` WRITE;
/*!40000 ALTER TABLE `usuarios_groups` DISABLE KEYS */;
/*!40000 ALTER TABLE `usuarios_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios_user_permissions`
--

DROP TABLE IF EXISTS `usuarios_user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios_user_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuarios_user_permissions_usuario_id_permission_id_474b33a5_uniq` (`usuario_id`,`permission_id`),
  KEY `usuarios_user_permis_permission_id_af615ca1_fk_auth_perm` (`permission_id`),
  CONSTRAINT `usuarios_user_permis_permission_id_af615ca1_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `usuarios_user_permis_usuario_id_232fd58d_fk_usuarios_` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios_user_permissions`
--

LOCK TABLES `usuarios_user_permissions` WRITE;
/*!40000 ALTER TABLE `usuarios_user_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `usuarios_user_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ventas`
--

DROP TABLE IF EXISTS `ventas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ventas` (
  `id_venta` int NOT NULL AUTO_INCREMENT,
  `numero_boleta` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_venta` datetime(6) NOT NULL,
  `total_venta` decimal(10,2) NOT NULL,
  `id_cliente` int DEFAULT NULL,
  `id_usuario` int NOT NULL,
  `tipo_pago` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_sucursal` int NOT NULL,
  `estado` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_anulacion` datetime(6) DEFAULT NULL,
  `motivo_anulacion` longtext COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id_venta`),
  UNIQUE KEY `numero_boleta` (`numero_boleta`),
  KEY `ventas_id_cliente_e685d518_fk_clientes_id_cliente` (`id_cliente`),
  KEY `ventas_id_usuario_feec0ec3_fk_usuarios_id_usuario` (`id_usuario`),
  KEY `ventas_id_sucursal_9bfc374c_fk_sucursales_id_sucursal` (`id_sucursal`),
  CONSTRAINT `ventas_id_cliente_e685d518_fk_clientes_id_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`),
  CONSTRAINT `ventas_id_sucursal_9bfc374c_fk_sucursales_id_sucursal` FOREIGN KEY (`id_sucursal`) REFERENCES `sucursales` (`id_sucursal`),
  CONSTRAINT `ventas_id_usuario_feec0ec3_fk_usuarios_id_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ventas`
--

LOCK TABLES `ventas` WRITE;
/*!40000 ALTER TABLE `ventas` DISABLE KEYS */;
/*!40000 ALTER TABLE `ventas` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-15 16:56:38
