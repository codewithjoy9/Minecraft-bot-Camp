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
    this.position = { x: 0, y: 0, z: 0 };
    this.isDead = false;
    this.state = BOT_STATES.IDLE;
  }

  setState(newState) {
    if (this.state !== newState) {
      logger.info(`State changed: ${this.state} -> ${newState}`);
      this.state = newState;
    }
  }

  canMove() {
    return this.isActive && !this.isDead;
  }

  async start() {
    if (this.client) {
      this.stop();
    }

    this.isActive = true;
    this.client = await createBotClient();
    this.setupEventListeners();
  }

  stop() {
    this.isActive = false;
    if (this.client) {
      this.client.close();
      this.client = null;
    }
    this.reconnector.reset();
    logger.info('Bot stopped.');
  }

  setupEventListeners() {
    this.client.on('join', () => {
      logger.info('Joined the server!');
      this.reconnector.reset();
    });

    this.client.on('spawn', (packet) => {
      logger.info('Bot spawned in the world.');
    });

    this.client.on('move_player', (packet) => {
      if (packet.runtime_entity_id === this.client.entityId) {
        this.position = packet.position;
      }
    });

    this.client.on('disconnect', (packet) => {
      const reason = packet.reason || 'Unknown';
      if (this.isActive) {
        this.reconnector.handleDisconnect(reason);
      }
    });

    this.client.on('error', (err) => {
      logger.error('Bot client error:', err);
      if (this.isActive) {
        this.reconnector.handleDisconnect(err.message);
      }
    });

    this.client.on('kick', (packet) => {
      logger.warn('Kicked from server:', packet.message);
      if (this.isActive) {
        this.reconnector.handleDisconnect(packet.message);
      }
    });

    this.client.on('respawn', (packet) => {
        logger.info('Bot respawned.');
        this.isDead = false;
    });
  }
}

module.exports = { BotManager, BOT_STATES };
