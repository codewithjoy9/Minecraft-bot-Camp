const logger = require('./logger');
const config = require('./config');

const MAX_DELAY_MS = 60000;

class Reconnector {
  constructor(botManager) {
    this.botManager = botManager;
    this.attempts = 0;
    this.timeout = null;
  }

  async handleDisconnect(reason) {
    logger.warn('Disconnected. Reason: ' + reason);

    if (this.attempts >= config.reconnect.maxAttempts) {
      logger.error(
        'Max reconnection attempts (' + config.reconnect.maxAttempts + ') reached. ' +
        'Giving up until next scheduled window.'
      );
      return;
    }

    this.attempts++;
    const rawDelay = config.reconnect.baseDelay * Math.pow(2, this.attempts - 1);
    const delay = Math.min(rawDelay, MAX_DELAY_MS);

    logger.info(
      'Reconnect attempt ' + this.attempts + '/' + config.reconnect.maxAttempts +
      ' in ' + (delay / 1000).toFixed(1) + 's...'
    );

    this.timeout = setTimeout(async () => {
      try {
        // Clean up old client before reconnecting
        await this.botManager.stop();
        await this.botManager.start();
        logger.info('Reconnected successfully.');
      } catch (err) {
        logger.error('Reconnection attempt ' + this.attempts + ' failed: ' + err.message);
        await this.handleDisconnect('reconnection attempt failed');
      }
    }, delay);
  }

  reset() {
    this.attempts = 0;
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
  }
}

module.exports = Reconnector;
