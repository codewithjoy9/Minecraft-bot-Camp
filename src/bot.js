const { createBotClient } = require('./auth');
const Reconnector = require('./reconnect');
const logger = require('./logger');

const BOT_STATES = {
  IDLE: 'IDLE',
  PATROLLING: 'PATROLLING',
  COMBAT: 'COMBAT',
  SLEEPING: 'SLEEPING'
};

class BotManager {
  constructor() {
    this.client = null;
    this.reconnector = new Reconnector(this);
    this.isActive = false;
    this.entityId = null;
    this.position = { x: 0, y: 0, z: 0 };
    this.health = 20;
    this.isDead = false;
    this.state = BOT_STATES.IDLE;
    this.checkInterval = null;
  }

  setState(newState) {
    if (this.state !== newState) {
      logger.info('State changed: ' + this.state + ' -> ' + newState);
      this.state = newState;
    }
  }

  canMove() {
    return this.isActive && !this.isDead && this.client !== null;
  }

  async start() {
    if (this.client) {
      await this.stop();
    }

    this.isActive = true;
    this.isDead = false;
    this.health = 20;
    this.entityId = null;
    this.state = BOT_STATES.IDLE;

    try {
      this.client = await createBotClient();
      this.setupEventListeners();
    } catch (err) {
      logger.error('Failed to start bot: ' + err.message);
      this.isActive = false;
      throw err;
    }
  }

  stop() {
    this.isActive = false;

    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }

    if (this.client) {
      try {
        this.client.removeAllListeners();
        this.client.close();
      } catch (err) {
        logger.warn('Error closing client: ' + err.message);
      }
      this.client = null;
    }

    this.reconnector.reset();
    this.state = BOT_STATES.IDLE;
    logger.info('Bot stopped.');
  }

  setupEventListeners() {
    this.client.on('join', () => {
      logger.info('Joined the server successfully.');
      this.reconnector.reset();
    });

    // Capture our entity ID from the start_game packet
    this.client.on('start_game', (packet) => {
      this.entityId = packet.runtime_entity_id;
      logger.info('Entity ID confirmed from start_game: ' + this.entityId);
    });

    this.client.on('spawn', () => {
      logger.info('Bot spawned in the world.');
      if (this.entityId === null && this.client.entityId) {
        this.entityId = this.client.entityId;
        logger.info('Entity ID confirmed from spawn: ' + this.entityId);
      }
    });

    // Track our own position via move_player, only when runtime_entity_id matches
    this.client.on('move_player', (packet) => {
      if (this.entityId !== null && packet.runtime_entity_id === this.entityId) {
        this.position = {
          x: packet.position.x,
          y: packet.position.y,
          z: packet.position.z
        };
      }
    });

    // Track health via update_attributes
    this.client.on('update_attributes', (packet) => {
      if (this.entityId === null) return;
      if (packet.runtime_entity_id !== this.entityId) return;

      const attributes = packet.attributes || [];
      for (const attr of attributes) {
        if (attr.name === 'minecraft:health') {
          const newHealth = attr.current !== undefined ? attr.current : attr.value;
          this.health = newHealth;

          if (newHealth <= 0 && !this.isDead) {
            this.isDead = true;
            logger.warn('Bot has died! Health reached 0.');
          }
          break;
        }
      }
    });

    // Respawn tracking
    this.client.on('respawn', (packet) => {
      if (this.isDead) {
        this.isDead = false;
        this.health = 20;
        logger.info('Bot has respawned.');
      }
    });

    this.client.on('disconnect', (packet) => {
      const reason = (packet && packet.message) ? packet.message : 'Unknown reason';
      logger.warn('Disconnected from server: ' + reason);
      if (this.isActive) {
        this.reconnector.handleDisconnect(reason);
      }
    });

    this.client.on('error', (err) => {
      logger.error('Client error: ' + (err ? err.message : 'unknown'));
      if (this.isActive) {
        this.reconnector.handleDisconnect(err ? err.message : 'client error');
      }
    });

    this.client.on('kick', (packet) => {
      const msg = (packet && packet.message) ? packet.message : 'no message';
      logger.warn('Kicked from server: ' + msg);
      if (this.isActive) {
        this.reconnector.handleDisconnect('kicked: ' + msg);
      }
    });
  }
}

module.exports = { BotManager, BOT_STATES };
