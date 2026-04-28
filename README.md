# Minecraft Bedrock Automation Bot

A production-grade Minecraft Bedrock automation bot built with Node.js and `bedrock-protocol`. Designed for persistent player presence, patrol behavior, and survival on multiplayer servers.

## Features

- **Microsoft/Xbox Authentication**: Connects using real player accounts.
- **Scheduled Presence**: Automatically joins at 10 PM and leaves at 3 AM daily.
- **Patrol Behavior**: Moves naturally between fixed coordinates (Checkpoint A and B).
- **Survival & Combat**: Detects and defends against nearby hostile mobs.
- **Nighttime Sleep**: Automatically searches for and sleeps in nearby beds.
- **Auto-Reconnect**: Robust reconnection logic with exponential backoff.
- **Production Logging**: Comprehensive logging using Winston.
- **Cloud Ready**: Designed for deployment on Railway.

## Project Structure

```
/src
  - main.js        # Entry point, module integration
  - scheduler.js   # node-cron based scheduling
  - auth.js        # Microsoft account authentication
  - bot.js         # Core bot client management
  - movement.js    # Basic movement and human-like behavior
  - patrol.js      # Patrol loop logic
  - combat.js      # Hostile mob detection and defense
  - sleepLogic.js  # Nighttime detection and bed usage
  - reconnect.js   # Reconnection handling
  - logger.js      # Winston logging configuration
  - config.js      # Configuration and environment variables
  - utils.js       # Utility functions
```

## Setup Instructions

### Prerequisites

- Node.js >= 18
- A dedicated Microsoft/Xbox account for the bot.

### Local Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
4. Fill in your credentials and server details in `.env`.

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SERVER_HOST` | Target Minecraft server address | `Chindi_chor-N3Pw.aternos.me` |
| `SERVER_PORT` | Target Minecraft server port | `64900` |
| `MICROSOFT_EMAIL` | Microsoft account email | - |
| `MICROSOFT_PASSWORD` | Microsoft account password | - |
| `START_TIME` | Cron schedule for bot start | `0 22 * * *` (10 PM) |
| `STOP_TIME` | Cron schedule for bot stop | `0 3 * * *` (3 AM) |
| `TIMEZONE` | Timezone for the schedule | `UTC` |

## Deployment on Railway

1. Connect your GitHub repository to Railway.
2. Railway will automatically detect the `Procfile` and start the `worker` service.
3. Configure the **Environment Variables** in the Railway project settings.
4. Ensure the `profilesFolder` (default `./auth-cache`) is accessible or handled if persistent storage is needed for session tokens.

## Behavior Details

- **Patrol**: The bot navigates between `(250, 71, -250)` and `(290, 73, -166)`.
- **Movement**: Includes randomized small steps, human-like pauses, and occasional jumps to avoid robotic detection.
- **Combat**: Prioritizes survival by attacking nearby hostiles within a 6-block radius.
- **Sleep**: If it becomes night in-game, the bot attempts to find a nearby bed to sleep.

## Logging

Logs are output to:
- `combined.log`: All events
- `error.log`: Only errors
- Console: Colorized human-readable logs
