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
      'minecraft:zombie_villager',
      'minecraft:witch',
      'minecraft:blaze',
      'minecraft:pillager',
      'minecraft:vindicator'
    ]);
    this.nearbyEntities = new Map();
  }

  setupListeners() {
    const client = this.botManager.client;

    // Track entities as they appear
    client.on('add_entity', (packet) => {
      if (packet && packet.runtime_id !== undefined) {
        this.nearbyEntities.set(packet.runtime_id, {
          runtime_id: packet.runtime_id,
          identifier: packet.identifier || '',
          position: packet.position
            ? { x: packet.position.x, y: packet.position.y, z: packet.position.z }
            : { x: 0, y: 0, z: 0 }
        });
      }
    });

    // Remove entities when they despawn or die
    client.on('remove_entity', (packet) => {
      if (packet && packet.entity_id_self !== undefined) {
        this.nearbyEntities.delete(packet.entity_id_self);
      }
    });

    // Update entity positions via move_entity_delta
    client.on('move_entity_delta', (packet) => {
      if (!packet || packet.runtime_entity_id === undefined) return;
      const entity = this.nearbyEntities.get(packet.runtime_entity_id);
      if (entity) {
        if (packet.x !== undefined) entity.position.x = packet.x;
        if (packet.y !== undefined) entity.position.y = packet.y;
        if (packet.z !== undefined) entity.position.z = packet.z;
      }
    });

    // Also handle full move_entity packets (absolute position)
    client.on('move_entity', (packet) => {
      if (!packet || packet.runtime_entity_id === undefined) return;
      const entity = this.nearbyEntities.get(packet.runtime_entity_id);
      if (entity && packet.position) {
        entity.position = {
          x: packet.position.x,
          y: packet.position.y,
          z: packet.position.z
        };
      }
    });
  }

  getNearestHostile() {
    let nearest = null;
    let minDist = Infinity;
    const ATTACK_RANGE = 6;

    for (const entity of this.nearbyEntities.values()) {
      if (!this.hostileMobs.has(entity.identifier)) continue;
      if (!entity.position) continue;

      const dist = this.getDistance(this.botManager.position, entity.position);
      if (dist < minDist) {
        minDist = dist;
        nearest = entity;
      }
    }

    return minDist < ATTACK_RANGE ? nearest : null;
  }

  getDistance(p1, p2) {
    if (!p1 || !p2) return Infinity;
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const dz = p1.z - p2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  async defend() {
    const target = this.getNearestHostile();
    if (!target) return false;

    this.botManager.setState(BOT_STATES.COMBAT);
    const dist = this.getDistance(this.botManager.position, target.position);
    logger.info('Defending against ' + target.identifier + ' at distance ' + dist.toFixed(2) + ' blocks');

    const dx = target.position.x - this.botManager.position.x;
    const dz = target.position.z - this.botManager.position.z;
    const yaw = Math.atan2(-dx, -dz) * (180 / Math.PI);

    // Face the target
    this.botManager.client.queue('move_player', {
      runtime_entity_id: this.botManager.entityId,
      position: this.botManager.position,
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

    // Attack the entity
    this.botManager.client.queue('inventory_transaction', {
      transaction: {
        legacy: { legacy_request_id: 0, legacy_slots: [] },
        transaction_type: 'item_use_on_entity',
        actions: [],
        action_type: 'attack',
        runtime_entity_id: target.runtime_id,
        hotbar_slot: 0,
        held_item: { network_id: 0, count: 0, metadata: 0, has_stack_id: false },
        player_pos: this.botManager.position,
        click_pos: { x: 0, y: 0, z: 0 }
      }
    });

    return true;
  }
}

module.exports = Combat;
