require('dotenv').config();

const REQUIRED_ENV_VARS = [
  'MICROSOFT_EMAIL',
  'MICROSOFT_PASSWORD',
  'SERVER_HOST',
  'SERVER_PORT'
];

const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(
    '[config] FATAL: Missing required environment variables: ' + missing.join(', ') + '\n' +
    '[config] Please set them before starting the bot.'
  );
  process.exit(1);
}

module.exports = {
  server: {
    host: process.env.SERVER_HOST,
    port: parseInt(process.env.SERVER_PORT, 10)
  },
  auth: {
    email: process.env.MICROSOFT_EMAIL,
    password: process.env.MICROSOFT_PASSWORD
  },
  schedule: {
    startTime: process.env.START_TIME || '0 22 * * *',
    stopTime: process.env.STOP_TIME || '0 3 * * *',
    timezone: process.env.TIMEZONE || 'UTC'
  },
  patrol: {
    checkpointA: { x: 250, y: 71, z: -250 },
    checkpointB: { x: 290, y: 73, z: -166 }
  },
  sleep: {
    bedCoordinates: process.env.BED_COORDINATES
      ? JSON.parse(process.env.BED_COORDINATES)
      : null
  },
  reconnect: {
    baseDelay: 5000,
    maxAttempts: 10
  }
};
