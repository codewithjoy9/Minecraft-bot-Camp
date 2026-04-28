const logger = require('./logger');
const { BOT_STATES } = require('./bot');

class Combat {
  constructor(botManager) {
    this.botManager = botManager;
    this.hostileMobs = new Set([
      'minecraft:zombie',
      'minecraft:skeleton',
      'minecraft:creeper',
      'minecraft:spider',
      'minecraft:enderman',
      'minecraft:husk',
      'minecraft:drowned',
      'minecraft:zombie_villager'
    ]);
    this.nearbyEntities = new Map();
  }

  setupListeners() {
    this.botManager.client.on('add_entity', (packet) => {
      this.nearbyEntities.set(packet.runtime_id, packet);
    });

    this.botManager.client.on('remove_entity', (packet) => {
      this.nearbyEntities.delete(packet.entity_id_self);
    });

    this.botManager.client.on('move_entity', (packet) => {
      for (const entry of packet.runtime_id) {
        if (this.nearbyEntities.has(entry.runtime_id)) {
            const entity = this.nearbyEntities.get(entry.runtime_id);
            entity.position = entry.position;
        }
      }
    });
  }

  getNearestHostile() {
    let nearest = null;
    let minDist = Infinity;

    for (const entity of this.nearbyEntities.values()) {
      if (this.hostileMobs.has(entity.identifier)) {
        const dist = this.getDistance(this.botManager.position, entity.position);
        if (dist < minDist) {
          minDist = dist;
          nearest = entity;
        }
      }
    }
    return minDist < 6 ? nearest : null;
  }

  getDistance(p1, p2) {
    if (!p1 || !p2) return Infinity;
    return Math.sqrt(
      Math.pow(p1.x - p2.x, 2) +
      Math.pow(p1.y - p2.y, 2) +
      Math.pow(p1.z - p2.z, 2)
    );
  }

  async defend() {
    const target = this.getNearestHostile();
    if (target) {
      this.botManager.setState(BOT_STATES.COMBAT);
      logger.info(`Defending against ${target.type} at distance ${this.getDistance(this.botManager.position, target.position).toFixed(2)}`);

      const dir = {
          x: target.position.x - this.botManager.position.x,
          z: target.position.z - this.botManager.position.z
      };
      const yaw = Math.atan2(-dir.x, -dir.z) * (180 / Math.PI);

      this.botManager.client.queue('move_player', {
          runtime_entity_id: this.botManager.client.entityId,
          position: this.botManager.position,
          pitch: 0,
          yaw: yaw,
          head_yaw: yaw,
          mode: 0,
          on_ground: true,
          teleport_cause: 0,
          tick: BigInt(0)
      });

      this.botManager.client.queue('inventory_transaction', {
        transaction: {
          legacy: { legacy_request_id: 0 },
          transaction_type: 'item_use_on_entity',
          actions: [],
          action_type: 'attack',
          runtime_entity_id: target.runtime_id,
          hotbar_slot: 0,
          held_item: { network_id: 0 },
          player_pos: this.botManager.position,
          click_pos: { x: 0, y: 0, z: 0 }
        }
      });
      return true;
    }
    return false;
  }
}

module.exports = Combat;
