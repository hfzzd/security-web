const sequelize = require('./config/db');
const Jadwal = require('./models/Jadwal');

async function syncJadwal() {
  try {
    console.log('Dropping and re-syncing Jadwal table...');
    await Jadwal.sync({ force: true });
    console.log('Jadwal table has been successfully re-synced with updated ENUM values');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

syncJadwal();