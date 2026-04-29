const Vec3 = require('vec3');
const logger = require('./logger');

class Movement {
  constructor(botManager) {
    this.botManager = botManager;
    this.lastPosition = null;
    this.stuckTicks = 0;
  }

  async walkTo(target, options) {
    const precision = (options && options.precision !== undefined) ? options.precision : 1.0;
    const timeout = (options && options.timeout !== undefined) ? options.timeout : 30000;
    const stateRequirement = (options && options.stateRequirement !== undefined) ? options.stateRequirement : null;

    const start = Date.now();
    logger.info('Walking to (' + target.x + ', ' + target.y + ', ' + target.z + ')');

    while (this.botManager.canMove()) {
      // Abort immediately if state no longer matches
      if (stateRequirement !== null && this.botManager.state !== stateRequirement) {
        logger.info('Movement aborted: state changed from ' + stateRequirement + ' to ' + this.botManager.state);
        return false;
      }

      if (Date.now() - start > timeout) {
        logger.warn('Walk timeout reached for destination (' + target.x + ', ' + target.y + ', ' + target.z + ')');
        return false;
      }

      const pos = this.botManager.position;
      const current = new Vec3(pos.x, pos.y, pos.z);
      const targetVec = new Vec3(target.x, target.y, target.z);
      const dist = current.distanceTo(targetVec);

      if (dist <= precision) {
        logger.info('Reached destination (' + target.x + ', ' + target.y + ', ' + target.z + ')');
        return true;
      }

      // Stuck detection
      if (this.lastPosition && current.distanceTo(this.lastPosition) < 0.05) {
        this.stuckTicks++;
      } else {
        this.stuckTicks = 0;
      }
      this.lastPosition = current.clone();

      if (this.stuckTicks > 10) {
        logger.warn('Bot appears stuck — attempting jump to break free');
        this.jump();
        this.stuckTicks = 0;
        await this._sleep(500);
        continue;
      }

      // Calculate direction and next step
      const dir = targetVec.minus(current).normalize();
      const stepSize = 0.25;
      const nextPos = current.plus(dir.scaled(stepSize));

      // Small natural variation to avoid perfectly straight-line movement
      nextPos.x += (Math.random() - 0.5) * 0.02;
      nextPos.z += (Math.random() - 0.5) * 0.02;

      const yaw = Math.atan2(-dir.x, -dir.z) * (180 / Math.PI);

      if (this.botManager.client && this.botManager.entityId !== null) {
        this.botManager.client.queue('move_player', {
          runtime_entity_id: this.botManager.entityId,
          position: { x: nextPos.x, y: nextPos.y, z: nextPos.z },
          pitch: 0,
          yaw: yaw,
          head_yaw: yaw,
          mode: 0,
          on_ground: true,
          riding_runtime_entity_id: BigInt(0),
          teleport_cause: 0,
          teleport_item: 0,
          tick: BigInt(0)
        });
      }

      // Occasional natural jump (~2% chance per tick)
      if (Math.random() < 0.02) {
        this.jump();
      }

      // ~20 ticks/second pace
      await this._sleep(50);
    }

    return false;
  }

  jump() {
    if (!this.botManager.client || this.botManager.entityId === null) return;
    const pos = this.botManager.position;
    this.botManager.client.queue('move_player', {
      runtime_entity_id: this.botManager.entityId,
      position: { x: pos.x, y: pos.y + 1.25, z: pos.z },
      pitch: 0,
      yaw: 0,
      head_yaw: 0,
      mode: 0,
      on_ground: false,
      riding_runtime_entity_id: BigInt(0),
      teleport_cause: 0,
      teleport_item: 0,
      tick: BigInt(0)
    });
  }

  _sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = Movement;
