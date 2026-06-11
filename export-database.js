const { exec } = require('child_process');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Default database configuration
let dbName = 'sampahkita_db';
let dbUser = 'root';
let dbPassword = 'your_mysql_password';
let dbHost = 'localhost';
let dbPort = '3306';

// Try to load environment variables
try {
  if (fs.existsSync('.env')) {
    console.log('Membaca konfigurasi dari file .env...');
    dotenv.config();
    
    // Override defaults with .env values if they exist
    dbName = process.env.DB_NAME || dbName;
    dbUser = process.env.DB_USER || dbUser;
    dbPassword = process.env.DB_PASSWORD || dbPassword;
    dbHost = process.env.DB_HOST || dbHost;
    dbPort = process.env.DB_PORT || dbPort;
  } else {
    console.log('File .env tidak ditemukan. Menggunakan nilai default...');
  }
} catch (error) {
  console.log('Error saat membaca file .env. Menggunakan nilai default...');
  console.error(error);
}

// Create export directory if it doesn't exist
const exportDir = path.join(__dirname, 'database-exports');
if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir);
}

// Generate filename with timestamp
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const filename = `${dbName}-${timestamp}.sql`;
const filePath = path.join(exportDir, filename);

// Build mysqldump command
let command = `mysqldump --host=${dbHost} --port=${dbPort} --user=${dbUser}`;

// Add password if it exists
if (dbPassword) {
  command += ` --password=${dbPassword}`;
}

// Add database name and output file
command += ` ${dbName} > "${filePath}"`;

console.log(`Exporting database ${dbName} to ${filePath}...`);

// Execute the command
exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error(`Error exporting database: ${error.message}`);
    return;
  }
  
  if (stderr) {
    console.error(`Warning during export: ${stderr}`);
    return;
  }
  
  console.log(`Database successfully exported to ${filePath}`);
  console.log(`The export contains the following tables: User, Jadwal, Laporan`);
  console.log(`You can import this file to another MySQL server using the command:`);
  console.log(`mysql -u [username] -p [database_name] < "${filePath}"`);
});