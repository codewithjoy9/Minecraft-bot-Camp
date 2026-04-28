const cron = require('node-cron');
const config = require('./config');
const logger = require('./logger');

function initScheduler(botManager) {
  logger.info(`Initializing scheduler with timezone: ${config.schedule.timezone}`);

  // Schedule to start
  cron.schedule(config.schedule.startTime, () => {
    logger.info('Scheduled start time reached (10 PM). Starting bot...');
    botManager.start().catch(err => {
      logger.error('Failed to start bot on schedule:', err);
    });
  }, {
    timezone: config.schedule.timezone
  });

  // Schedule to stop
  cron.schedule(config.schedule.stopTime, () => {
    logger.info('Scheduled stop time reached (3 AM). Stopping bot...');
    botManager.stop();
  }, {
    timezone: config.schedule.timezone
  });

  logger.info(`Bot scheduled to run between ${config.schedule.startTime} and ${config.schedule.stopTime}`);
}

module.exports = { initScheduler };
