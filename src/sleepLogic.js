const logger = require('./logger');
const config = require('./config');
const { BOT_STATES } = require('./bot');

class SleepLogic {
  constructor(botManager, movement) {
    this.botManager = botManager;
    this.movement = movement;
    this.isNight = false;
    this.isSleeping = false;
  }

  setupListeners() {
    this.botManager.client.on('set_time', (packet) => {
      const time = packet.time % 24000;
      this.isNight = time >= 13000 && time <= 23000;
    });

    // Wake up if the server sends a day-cycle change while sleeping
    this.botManager.client.on('player_action', (packet) => {
      if (packet && packet.action === 'stop_sleeping') {
        if (this.isSleeping) {
          this.isSleeping = false;
          logger.info('Bot woke up from sleep.');
          if (this.botManager.state === BOT_STATES.SLEEPING) {
            this.botManager.setState(BOT_STATES.PATROLLING);
          }
        }
      }
    });
  }

  async checkAndSleep() {
    // Only sleep if night, bed is configured, and not already sleeping
    if (!this.isNight) return false;
    if (this.isSleeping) return true;

    const bedPosition = config.sleep.bedCoordinates;
    if (!bedPosition) return false;

    this.botManager.setState(BOT_STATES.SLEEPING);
    logger.info('It is night — moving to bed at (' + bedPosition.x + ', ' + bedPosition.y + ', ' + bedPosition.z + ')');

    const reached = await this.movement.walkTo(bedPosition, {
      precision: 2.0,
      stateRequirement: BOT_STATES.SLEEPING
    });

    if (!reached || this.botManager.state !== BOT_STATES.SLEEPING) {
      return false;
    }

    // Send interact packet to use the bed block
    // In bedrock-protocol the correct action to use a bed is 'interact' with the block
    this.botManager.client.queue('block_entity_data', {
      position: {
        x: Math.floor(bedPosition.x),
        y: Math.floor(bedPosition.y),
        z: Math.floor(bedPosition.z)
      },
      nbt: {}
    });

    // Also send player_action with sleep to actually initiate the sleep state
    this.botManager.client.queue('player_action', {
      runtime_entity_id: this.botManager.entityId,
      action: 'start_sleeping',
      position: {
        x: Math.floor(bedPosition.x),
        y: Math.floor(bedPosition.y),
        z: Math.floor(bedPosition.z)
      },
      result_position: {
        x: Math.floor(bedPosition.x),
        y: Math.floor(bedPosition.y),
        z: Math.floor(bedPosition.z)
      },
      face: 0
    });

    this.isSleeping = true;
    logger.info('Sleep initiated successfully.');
    return true;
  }
}

module.exports = SleepLogic;
