const config = require('./config');
const logger = require('./logger');
const { BOT_STATES } = require('./bot');

class Patrol {
  constructor(botManager, movement) {
    this.botManager = botManager;
    this.movement = movement;
    this.isPatrolling = false;
  }

  async start() {
    if (this.isPatrolling) return;
    this.isPatrolling = true;
    logger.info('Patrol loop started.');

    while (this.isPatrolling && this.botManager.isActive) {
      // If bot is not in a PATROLLING-compatible state, pause and retry
      if (this.botManager.state !== BOT_STATES.PATROLLING && this.botManager.state !== BOT_STATES.IDLE) {
        await this._sleep(1000);
        continue;
      }

      this.botManager.setState(BOT_STATES.PATROLLING);

      // Walk to Checkpoint A
      const reachedA = await this.movement.walkTo(config.patrol.checkpointA, {
        stateRequirement: BOT_STATES.PATROLLING
      });

      if (!this.isPatrolling || !this.botManager.isActive) break;

      if (this.botManager.state !== BOT_STATES.PATROLLING) {
        await this._sleep(1000);
        continue;
      }

      if (reachedA) {
        await this.randomPause();
      }

      if (!this.isPatrolling || !this.botManager.isActive) break;

      if (this.botManager.state !== BOT_STATES.PATROLLING) {
        await this._sleep(1000);
        continue;
      }

      // Walk to Checkpoint B
      const reachedB = await this.movement.walkTo(config.patrol.checkpointB, {
        stateRequirement: BOT_STATES.PATROLLING
      });

      if (!this.isPatrolling || !this.botManager.isActive) break;

      if (this.botManager.state !== BOT_STATES.PATROLLING) {
        await this._sleep(1000);
        continue;
      }

      if (reachedB) {
        await this.randomPause();
      }
    }

    logger.info('Patrol loop exited.');
  }

  stop() {
    this.isPatrolling = false;
    logger.info('Patrol stopped.');
  }

  async randomPause() {
    const pauseMs = 2000 + Math.random() * 3000;
    logger.info('Pausing at checkpoint for ' + Math.round(pauseMs) + 'ms');
    await this._sleep(pauseMs);
  }

  _sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = Patrol;
