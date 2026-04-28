const Vec3 = require('vec3');
const logger = require('./logger');

class Movement {
  constructor(botManager) {
    this.botManager = botManager;
    this.lastPosition = null;
    this.stuckTicks = 0;
  }

  async walkTo(target, options = {}) {
    const {
      precision = 1.0,
      timeout = 30000,
      stateRequirement = null // Only move if bot is in this state
    } = options;

    const start = Date.now();
    logger.info(`Walking to ${target.x}, ${target.y}, ${target.z}`);

    while (this.botManager.canMove()) {
      if (stateRequirement && this.botManager.state !== stateRequirement) {
        logger.info(`Stopping movement: state changed from ${stateRequirement} to ${this.botManager.state}`);
        return false;
      }

      if (Date.now() - start > timeout) {
        logger.warn('Walk timeout reached');
        return false;
      }

      const current = new Vec3(this.botManager.position.x, this.botManager.position.y, this.botManager.position.z);
      const targetVec = new Vec3(target.x, target.y, target.z);
      const dist = current.distanceTo(targetVec);

      if (dist <= precision) {
        logger.info(`Reached destination: ${target.x}, ${target.y}, ${target.z}`);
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
        logger.warn('Bot seems stuck. Attempting to jump...');
        this.jump();
        this.stuckTicks = 0;
        await new Promise(resolve => setTimeout(resolve, 500)); // Wait for jump
        continue;
      }

      const dir = targetVec.minus(current).normalize();
      const stepSize = 0.25;
      const nextPos = current.plus(dir.scaled(stepSize));

      // Natural movement: randomized small variations
      nextPos.x += (Math.random() - 0.5) * 0.02;
      nextPos.z += (Math.random() - 0.5) * 0.02;

      // Update position via move_player packet
      const yaw = Math.atan2(-dir.x, -dir.z) * (180 / Math.PI);
      this.botManager.client.queue('move_player', {
        runtime_entity_id: this.botManager.client.entityId,
        position: { x: nextPos.x, y: nextPos.y, z: nextPos.z },
        pitch: 0,
        yaw: yaw,
        head_yaw: yaw,
        mode: 0,
        on_ground: true,
        teleport_cause: 0,
        tick: BigInt(0)
      });

      // Randomized pause to look human-like (approx 20 ticks per second)
      await new Promise(resolve => setTimeout(resolve, 50));

      // Occasional natural jump
      if (Math.random() < 0.02) {
        this.jump();
      }
    }
    return false;
  }

  jump() {
    if (!this.botManager.client) return;
    const pos = this.botManager.position;
    this.botManager.client.queue('move_player', {
        runtime_entity_id: this.botManager.client.entityId,
        position: { x: pos.x, y: pos.y + 1.25, z: pos.z },
        pitch: 0,
        yaw: 0,
        head_yaw: 0,
        mode: 0,
        on_ground: false,
        teleport_cause: 0,
        tick: BigInt(0)
    });
  }
}

module.exports = Movement;
