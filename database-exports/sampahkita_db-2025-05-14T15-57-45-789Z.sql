-- MySQL dump 10.13  Distrib 8.0.30, for Win64 (x86_64)
--
-- Host: localhost    Database: sampahkita_db
-- ------------------------------------------------------
-- Server version	8.0.30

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
-- Table structure for table `jadwals`
--

DROP TABLE IF EXISTS `jadwals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jadwals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tanggal` date NOT NULL,
  `waktu` time NOT NULL,
  `lokasi` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('Terjadwal','Selesai','Dibatalkan') COLLATE utf8mb4_unicode_ci DEFAULT 'Terjadwal',
  `keterangan` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `userId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `jadwals_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jadwals`
--

LOCK TABLES `jadwals` WRITE;
/*!40000 ALTER TABLE `jadwals` DISABLE KEYS */;
INSERT INTO `jadwals` VALUES (1,'2026-06-10','09:00:00','Jl. Dago (Depan terminal)','Terjadwal','Pengambilan sampah organik dan non-organik mingguan.','2026-06-08 01:30:06','2026-06-08 01:30:06',3),(2,'2026-06-11','10:30:00','Jl. Dipatiukur (Dekat UNPAD)','Terjadwal','Pengangkutan sampah plastik/daur ulang.','2026-06-08 01:30:06','2026-06-08 01:30:06',4),(3,'2026-06-05','08:00:00','Jl. Dago No. 123','Selesai','Rutinitas pengambilan sampah domestik.','2026-06-08 01:30:06','2026-06-08 01:30:06',3);
/*!40000 ALTER TABLE `jadwals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `laporans`
--

DROP TABLE IF EXISTS `laporans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `laporans` (
  `id` int NOT NULL AUTO_INCREMENT,
  `judul` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `deskripsi` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `lokasi` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gambar` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','process','resolved') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `tanggalLaporan` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `userId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `laporans_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `laporans`
--

LOCK TABLES `laporans` WRITE;
/*!40000 ALTER TABLE `laporans` DISABLE KEYS */;
INSERT INTO `laporans` VALUES (1,'Penumpukan Sampah di Pinggir Jalan Dago','Ada penumpukan sampah liar plastik yang cukup banyak di trotoar Dago, menimbulkan bau tidak sedap.','Trotoar Jl. Dago No. 100','/uploads/sample-dago.jpg','pending','2026-06-08 01:30:06','2026-06-08 01:30:06','2026-06-08 01:30:06',3),(2,'Tempat Sampah Umum Rusak','Tempat sampah pemilahan di dekat halte Dipatiukur pecah dan tidak bisa digunakan lagi.','Halte bus Dipatiukur',NULL,'process','2026-06-07 01:30:06','2026-06-08 01:30:06','2026-06-08 01:30:06',4);
/*!40000 ALTER TABLE `laporans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `passwordresettokens`
--

DROP TABLE IF EXISTS `passwordresettokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `passwordresettokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL COMMENT 'ID user pemilik token',
  `tokenHash` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'SHA-256 hash dari token. Token asli dikirim via email, tidak disimpan.',
  `expiresAt` datetime NOT NULL COMMENT 'Waktu kadaluarsa token',
  `used` tinyint(1) DEFAULT '0' COMMENT 'Apakah token sudah digunakan (one-time use)',
  `ip` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'IP yang melakukan request reset',
  `createdAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tokenHash` (`tokenHash`),
  KEY `password_reset_tokens_user_id` (`userId`),
  KEY `password_reset_tokens_token_hash` (`tokenHash`),
  KEY `password_reset_tokens_expires_at` (`expiresAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `passwordresettokens`
--

LOCK TABLES `passwordresettokens` WRITE;
/*!40000 ALTER TABLE `passwordresettokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `passwordresettokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `securitylogs`
--

DROP TABLE IF EXISTS `securitylogs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `securitylogs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `event` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Tipe event: AUTH, AUTHZ, WAF, IDS, UPLOAD, SYSTEM, RATELIMIT',
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Aksi spesifik: LOGIN_SUCCESS, WAF_BLOCKED, etc.',
  `userId` int DEFAULT NULL COMMENT 'ID user yang terlibat (null jika belum login)',
  `ip` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `userAgent` text COLLATE utf8mb4_unicode_ci,
  `path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `method` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `statusCode` int DEFAULT NULL,
  `details` text COLLATE utf8mb4_unicode_ci COMMENT 'Detail tambahan dalam format JSON string',
  `severity` enum('info','warn','error','critical') COLLATE utf8mb4_unicode_ci DEFAULT 'info',
  `createdAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `security_logs_event` (`event`),
  KEY `security_logs_action` (`action`),
  KEY `security_logs_ip` (`ip`),
  KEY `security_logs_user_id` (`userId`),
  KEY `security_logs_severity` (`severity`),
  KEY `security_logs_created_at` (`createdAt`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `securitylogs`
--

LOCK TABLES `securitylogs` WRITE;
/*!40000 ALTER TABLE `securitylogs` DISABLE KEYS */;
INSERT INTO `securitylogs` VALUES (1,'AUTH','LOGIN_SUCCESS',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64)','/api/auth/login','POST',200,'{\"email\":\"superadmin@sampahkita.com\"}','info','2026-06-08 01:30:06'),(2,'WAF','SQL_INJECTION_BLOCKED',NULL,'192.168.1.105','curl/7.68.0','/api/laporan?id=1%20OR%201=1','GET',403,'{\"matchedRule\":\"SQL Injection pattern detected in query param\"}','critical','2026-06-08 01:30:06');
/*!40000 ALTER TABLE `securitylogs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('user','admin','superadmin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `location` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `twoFactorSecret` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `twoFactorEnabled` tinyint(1) DEFAULT '0',
  `refreshToken` text COLLATE utf8mb4_unicode_ci,
  `loginAttempts` int DEFAULT '0',
  `lockUntil` datetime DEFAULT NULL,
  `lastLogin` datetime DEFAULT NULL,
  `lastLoginIP` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Super Administrator','superadmin@sampahkita.com','$2b$10$0PUmBaNsc3BO8WEtflq8durXWARyH4ZjVdfSoHbNbHQP/OX0/DF5m','superadmin','58ff836d5feef3e77c775675f2596358:52bcfa6e55fe48f3e708d38e9c8ad9ab5ddd3f854b0a318fab157508874f2821',NULL,0,NULL,0,NULL,NULL,NULL,1,'2026-06-08 01:30:06','2026-06-08 01:30:06'),(2,'Admin Coblong','admin@sampahkita.com','$2b$10$kLoQr7r6lbJaLjweNS/Wv.gvXVbxdHxjfORkQh96qBa3JUJE0z1c.','admin','9f1d6615004b8ff15013e1bf255d66a7:7fb6963a028b4c2307d307adb040d51e105dfa08c55b6a00e89fb87fb35360a1',NULL,0,NULL,0,NULL,NULL,NULL,1,'2026-06-08 01:30:06','2026-06-08 01:30:06'),(3,'Ahmad Fauzi','ahmad@gmail.com','$2b$10$Y0htCG8Pg6hmhOisn6ym5.J.6z/1bb5NcQ/WAEc13ji7mjjedXev.','user','809f893e3402270fbdcd79a085c6b757:f7b18f191b4183315038a76163ae6aed4b8c41728a3e253be8cd50ef02bd5df9',NULL,0,NULL,0,NULL,NULL,NULL,1,'2026-06-08 01:30:06','2026-06-08 01:30:06'),(4,'Siti Aminah','siti@gmail.com','$2b$10$Y0htCG8Pg6hmhOisn6ym5.J.6z/1bb5NcQ/WAEc13ji7mjjedXev.','user','f72851242fe3b0c786e01ae3bd105f51:b8eff1850668d354ce9d9b1dc5c770d3e228f6be388df6a397b1e3e4f574f436',NULL,0,NULL,0,NULL,NULL,NULL,1,'2026-06-08 01:30:06','2026-06-08 01:30:06');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-06-08  8:30:16
