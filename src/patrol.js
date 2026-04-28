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
    logger.info('Starting patrol loop...');

    while (this.isPatrolling && this.botManager.isActive) {
      this.botManager.setState(BOT_STATES.PATROLLING);

      // Move to Checkpoint A
      const reachedA = await this.movement.walkTo(config.patrol.checkpointA, {
          stateRequirement: BOT_STATES.PATROLLING
      });

      if (reachedA && this.botManager.state === BOT_STATES.PATROLLING) {
          await this.randomPause();
      }

      if (this.botManager.state !== BOT_STATES.PATROLLING) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
      }

      // Move to Checkpoint B
      const reachedB = await this.movement.walkTo(config.patrol.checkpointB, {
          stateRequirement: BOT_STATES.PATROLLING
      });

      if (reachedB && this.botManager.state === BOT_STATES.PATROLLING) {
          await this.randomPause();
      }

      if (this.botManager.state !== BOT_STATES.PATROLLING) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
      }
    }
  }

  stop() {
    this.isPatrolling = false;
    logger.info('Patrol stopped.');
  }

  async randomPause() {
    const pauseTime = 2000 + Math.random() * 3000;
    logger.info(`Random pause for ${Math.round(pauseTime)}ms`);
    await new Promise(resolve => setTimeout(resolve, pauseTime));
  }
}

module.exports = Patrol;
