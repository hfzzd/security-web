/**
 * Script untuk menambahkan user admin dan super admin ke database
 */
const bcrypt = require("bcrypt");
const User = require("../models/User");
const sequelize = require("../config/db");

async function addAdminUsers() {
  try {
    // Pastikan koneksi database terbuka
    await sequelize.authenticate();
    console.log("Koneksi database berhasil.");

    // Hash password untuk admin dan super admin
    const adminPassword = await bcrypt.hash("admin123", 10);
    const superAdminPassword = await bcrypt.hash("superadmin123", 10);

    // Cek apakah admin sudah ada
    const existingAdmin = await User.findOne({
      where: { email: "admin@sampahkita.com" },
    });
    if (!existingAdmin) {
      // Buat user admin
      await User.create({
        name: "admin",
        email: "admin@sampahkita.com",
        password: adminPassword,
        role: "admin",
        location: "Kantor Pusat",
      });
      console.log("User admin berhasil dibuat.");
    } else {
      console.log("User admin sudah ada.");
    }

    // Cek apakah super admin sudah ada
    const existingSuperAdmin = await User.findOne({
      where: { email: "superadmin@sampahkita.com" },
    });
    if (!existingSuperAdmin) {
      // Buat user super admin
      await User.create({
        name: "superadministrator",
        email: "superadmin@sampahkita.com",
        password: superAdminPassword,
        role: "superadmin", // Sesuai dengan enum di model User dan definisi MySQL
        location: "Kantor Pusat",
      });
      console.log("User super admin berhasil dibuat.");
    } else {
      console.log("User super admin sudah ada.");
    }

    console.log("Proses selesai.");
    process.exit(0);
  } catch (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }
}

// Jalankan fungsi
addAdminUsers();
