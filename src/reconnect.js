const logger = require('./logger');
const config = require('./config');

class Reconnector {
  constructor(botManager) {
    this.botManager = botManager;
    this.attempts = 0;
    this.timeout = null;
  }

  async handleDisconnect(reason) {
    logger.warn(`Disconnected from server. Reason: ${reason}`);

    if (this.attempts < config.reconnect.maxAttempts) {
      this.attempts++;
      const delay = config.reconnect.delay * Math.pow(2, this.attempts - 1);
      logger.info(`Reconnecting in ${delay}ms... (Attempt ${this.attempts}/${config.reconnect.maxAttempts})`);

      this.timeout = setTimeout(async () => {
        try {
          await this.botManager.start();
          this.reset();
        } catch (error) {
          logger.error('Reconnection attempt failed:', error);
          this.handleDisconnect('Reconnection failed');
        }
      }, delay);
    } else {
      logger.error('Max reconnection attempts reached. Stopping.');
    }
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
