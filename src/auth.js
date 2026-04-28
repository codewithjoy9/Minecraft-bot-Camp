const bedrock = require('bedrock-protocol');
const config = require('./config');
const logger = require('./logger');

async function createBotClient() {
  try {
    logger.info(`Attempting to connect to ${config.server.host}:${config.server.port} with user ${config.auth.email}`);

    const client = bedrock.createClient({
      host: config.server.host,
      port: config.server.port,
      profilesFolder: config.auth.profilesFolder,
      username: config.auth.email,
      offline: false,
      onMsaCode: (data) => {
        logger.warn('*** MICROSOFT AUTHENTICATION REQUIRED ***');
        logger.warn(`Please visit: ${data.verification_uri}`);
        logger.warn(`And enter code: ${data.user_code}`);
        logger.warn('This is required once per session/cache expiry.');
      }
    });

    return client;
  } catch (error) {
    logger.error('Failed to create bot client:', error);
    throw error;
  }
}

module.exports = { createBotClient };
