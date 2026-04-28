const logger = require('./logger');
const config = require('./config');
const { BOT_STATES } = require('./bot');

class SleepLogic {
  constructor(botManager, movement) {
    this.botManager = botManager;
    this.movement = movement;
    this.isNight = false;
  }

  setupListeners() {
    this.botManager.client.on('set_time', (packet) => {
      const time = packet.time % 24000;
      this.isNight = time >= 13000 && time <= 23000;
    });
  }

  async checkAndSleep() {
    if (this.isNight) {
      const bedPosition = this.findNearbyBed();

      if (bedPosition) {
        this.botManager.setState(BOT_STATES.SLEEPING);
        logger.info(`Found a bed. Moving to sleep.`);

        const reached = await this.movement.walkTo(bedPosition, {
            stateRequirement: BOT_STATES.SLEEPING
        });

        if (reached && this.botManager.state === BOT_STATES.SLEEPING) {
            this.botManager.client.queue('player_action', {
                runtime_entity_id: this.botManager.client.entityId,
                action: 'start_sleeping',
                position: bedPosition,
                result_code: 0
            });
            return true;
        }
      }
    }
    return false;
  }

  findNearbyBed() {
    return config.sleep.bedCoordinates;
  }
}

module.exports = SleepLogic;
