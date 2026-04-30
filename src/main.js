require('dotenv').config();

const { BotManager, BOT_STATES } = require('./bot');
const { initScheduler } = require('./scheduler');
const { startHealthServer } = require('./healthcheck');
const Movement = require('./movement');
const Patrol = require('./patrol');
const Combat = require('./combat');
const SleepLogic = require('./sleepLogic');
const logger = require('./logger');

async function main() {
  logger.info('=== Minecraft Bedrock Automation Bot Starting ===');

  const botManager = new BotManager();
  const movement = new Movement(botManager);
  const patrol = new Patrol(botManager, movement);
  const combat = new Combat(botManager);
  const sleepLogic = new SleepLogic(botManager, movement);

  // Start the health-check HTTP server (keeps Railway happy)
  startHealthServer(botManager);

  // Wrap setupEventListeners to inject module listeners after core ones are set
  const _coreSetup = botManager.setupEventListeners.bind(botManager);
  botManager.setupEventListeners = function () {
    _coreSetup();

    // Register combat entity tracking listeners
    combat.setupListeners();

    // Register sleep time-of-day listener
    sleepLogic.setupListeners();

    // When the bot confirms it has spawned, kick off all behaviours
    this.client.once('spawn', () => {
      logger.info('Spawn confirmed — starting patrol and behaviour loop.');

      // Reset the reconnector on successful spawn
      this.reconnector.reset();

      // Kick off the non-blocking patrol loop
      patrol.start().catch((err) => {
        logger.error(`Patrol loop crashed: ${err.message}`);
      });

      // Periodic behaviour tick: combat → sleep → idle
      let busy = false;
      this.checkInterval = setInterval(async () => {
        if (!this.isActive || this.isDead || busy) return;
        busy = true;

        try {
          // Priority 1: combat (defend against hostiles)
          const attacked = await combat.defend();
          if (attacked) return;

          // Priority 2: sleep during night if bed is configured
          const sleeping = await sleepLogic.checkAndSleep();
          if (sleeping) return;

          // Return to patrol if nothing else demands attention
          if (
            this.state !== BOT_STATES.PATROLLING &&
            this.state !== BOT_STATES.IDLE
          ) {
            this.setState(BOT_STATES.PATROLLING);
          }
        } catch (err) {
          logger.error(`Behaviour tick error: ${err.message}`);
        } finally {
          busy = false;
        }
      }, 2000);
    });
  };

  // Boot the scheduler (may start the bot immediately if inside active window)
  initScheduler(botManager);

  // ── Signal & error handlers ────────────────────────────────────────────────

  async function shutdown(signal) {
    logger.info(`Received ${signal} — shutting down gracefully.`);
    patrol.stop();
    await botManager.stop();
    process.exit(0);
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  process.on('uncaughtException', (err) => {
    logger.error(`Uncaught exception: ${err.message}`, { stack: err.stack });
    // Attempt clean shutdown; if that fails, force exit
    patrol.stop();
    botManager.stop().finally(() => process.exit(1));
  });

  process.on('unhandledRejection', (reason) => {
    // Log but do NOT exit — the bot should stay alive through transient errors
    const msg = reason instanceof Error ? reason.message : String(reason);
    logger.error(`Unhandled promise rejection: ${msg}`);
  });
}

main().catch((err) => {
  console.error(`Fatal startup error: ${err.message}`);
  process.exit(1);
});
