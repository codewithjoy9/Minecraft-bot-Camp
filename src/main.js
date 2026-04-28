const { BotManager, BOT_STATES } = require('./bot');
const { initScheduler } = require('./scheduler');
const Movement = require('./movement');
const Patrol = require('./patrol');
const Combat = require('./combat');
const SleepLogic = require('./sleepLogic');
const logger = require('./logger');

async function main() {
  logger.info('Starting Minecraft Bedrock Automation Bot...');

  const botManager = new BotManager();

  // Initialize modules
  const movement = new Movement(botManager);
  const patrol = new Patrol(botManager, movement);
  const combat = new Combat(botManager);
  const sleepLogic = new SleepLogic(botManager, movement);

  // Hook modules into bot events
  const originalSetupListeners = botManager.setupEventListeners;
  botManager.setupEventListeners = function() {
    originalSetupListeners.call(this);
    combat.setupListeners();
    sleepLogic.setupListeners();

    this.client.on('spawn', () => {
        // Start behaviors when spawned
        patrol.start();

        // Interval for periodic checks (combat, sleep)
        let isProcessingInterval = false;
        const checkInterval = setInterval(async () => {
            if (!this.isActive || this.isDead) {
                clearInterval(checkInterval);
                return;
            }

            if (isProcessingInterval) return;
            isProcessingInterval = true;

            try {
                // Priority 1: Self-survival (Combat)
                const defended = await combat.defend();
                if (defended) {
                    isProcessingInterval = false;
                    return;
                }

                // Priority 2: Sleep if night
                const sleeping = await sleepLogic.checkAndSleep();
                if (sleeping) {
                    isProcessingInterval = false;
                    return;
                }

                // Default state if nothing else is happening
                if (this.state !== BOT_STATES.PATROLLING && this.state !== BOT_STATES.IDLE) {
                    this.setState(BOT_STATES.PATROLLING);
                }
            } catch (err) {
                logger.error('Error in behavior interval:', err);
            } finally {
                isProcessingInterval = false;
            }
        }, 2000);
    });
  };

  // Initialize scheduler
  initScheduler(botManager);

  // Handle process termination
  process.on('SIGINT', () => {
    logger.info('Received SIGINT. Shutting down...');
    botManager.stop();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    logger.info('Received SIGTERM. Shutting down...');
    botManager.stop();
    process.exit(0);
  });

  // Global error handling
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    botManager.stop();
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });
}

main().catch(err => {
  logger.error('Failed to initialize bot application:', err);
  process.exit(1);
});
