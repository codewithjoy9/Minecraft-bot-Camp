const cron = require('node-cron');
const config = require('./config');
const logger = require('./logger');

function isCurrentlyInActiveWindow() {
  const timezone = config.schedule.timezone;
  const now = new Date();

  // Get current hour in the configured timezone
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: 'numeric',
    hour12: false
  });
  const currentHour = parseInt(formatter.format(now), 10);

  // Active window: 22:00 (10 PM) through 02:59 (just before 3 AM)
  // Hours: 22, 23, 0, 1, 2
  return currentHour >= 22 || currentHour < 3;
}

function initScheduler(botManager) {
  logger.info('Initializing scheduler (timezone: ' + config.schedule.timezone + ')');
  logger.info('Schedule: start at ' + config.schedule.startTime + ', stop at ' + config.schedule.stopTime);

  // Check immediately on startup — if we're inside the active window, start now
  if (isCurrentlyInActiveWindow()) {
    logger.info('Current time is within the active window (10 PM – 3 AM). Starting bot immediately.');
    botManager.start().catch((err) => {
      logger.error('Immediate startup failed: ' + err.message);
    });
  } else {
    logger.info('Outside active window. Bot will start at the next scheduled trigger.');
  }

  // Schedule: start at 10 PM
  cron.schedule(config.schedule.startTime, () => {
    logger.info('Scheduled start triggered (10 PM). Starting bot...');
    if (!botManager.isActive) {
      botManager.start().catch((err) => {
        logger.error('Scheduled start failed: ' + err.message);
      });
    } else {
      logger.info('Bot is already active — skipping scheduled start.');
    }
  }, {
    timezone: config.schedule.timezone
  });

  // Schedule: stop at 3 AM
  cron.schedule(config.schedule.stopTime, () => {
    logger.info('Scheduled stop triggered (3 AM). Stopping bot...');
    botManager.stop();
  }, {
    timezone: config.schedule.timezone
  });
}

module.exports = { initScheduler };
