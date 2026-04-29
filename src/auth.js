const bedrock = require('bedrock-protocol');
const config = require('./config');
const logger = require('./logger');

async function createBotClient() {
  logger.info('Creating bot client for ' + config.server.host + ':' + config.server.port);
  logger.info('Authenticating as ' + config.auth.email);

  try {
    const client = bedrock.createClient({
      host: config.server.host,
      port: config.server.port,
      username: config.auth.email,
      offline: false,
      onMsaCode: (data) => {
        logger.warn('=== MICROSOFT AUTHENTICATION REQUIRED ===');
        logger.warn('Visit: ' + data.verification_uri);
        logger.warn('Enter code: ' + data.user_code);
        logger.warn('Waiting for authentication to complete...');
      }
    });

    return client;
  } catch (err) {
    logger.error('Failed to create bot client: ' + err.message);
    throw err;
  }
}

module.exports = { createBotClient };
