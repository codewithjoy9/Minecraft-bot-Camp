require('dotenv').config();

module.exports = {
  server: {
    host: process.env.SERVER_HOST || 'Chindi_chor-N3Pw.aternos.me',
    port: parseInt(process.env.SERVER_PORT) || 64900,
  },
  auth: {
    email: process.env.MICROSOFT_EMAIL,
    password: process.env.MICROSOFT_PASSWORD,
    profilesFolder: './auth-cache'
  },
  schedule: {
    startTime: process.env.START_TIME || '0 22 * * *', // 10 PM
    stopTime: process.env.STOP_TIME || '0 3 * * *',   // 3 AM
    timezone: process.env.TIMEZONE || 'UTC'
  },
  patrol: {
    checkpointA: { x: 250, y: 71, z: -250 },
    checkpointB: { x: 290, y: 73, z: -166 },
  },
  sleep: {
    bedCoordinates: process.env.BED_COORDINATES ? JSON.parse(process.env.BED_COORDINATES) : null
  },
  reconnect: {
    delay: 5000,
    maxAttempts: 10
  }
};
