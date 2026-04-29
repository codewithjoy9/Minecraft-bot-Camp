# Minecraft Bedrock Automation Bot

A production-grade Minecraft Bedrock automation bot built with Node.js and `bedrock-protocol`. Designed for persistent player presence on multiplayer servers with patrol behaviour, combat defense, nighttime sleep, and robust auto-reconnect.

Deployment target: **Railway.app** (worker process — no web server, ephemeral filesystem).

---

## Features

- **Microsoft / Xbox Authentication** — connects using a real player account via MSA device-code flow
- **Scheduled Presence** — automatically joins at 10 PM and leaves at 3 AM in your configured timezone
- **Immediate Start** — if the process starts while already inside the active window, the bot joins right away
- **Patrol Behaviour** — walks naturally between two configurable checkpoints with human-like pauses
- **Combat / Self-Defence** — detects hostile mobs within 6 blocks and attacks them automatically
- **Nighttime Sleep** — walks to a configured bed and sleeps when night falls in-game
- **Auto-Reconnect** — exponential backoff reconnection (cap: 60 s) up to 10 attempts
- **Health Check Endpoint** — lightweight HTTP server on `GET /health` for Railway uptime monitoring
- **Console-Only Logging** — colourised Winston output; no log files (Railway filesystem is ephemeral)
- **Graceful Shutdown** — handles `SIGINT` / `SIGTERM` cleanly; survives unhandled promise rejections

---

## Project Structure

```
/
├── Procfile               # Railway worker entry point
├── package.json
├── .env.example           # All supported environment variables
└── src/
    ├── main.js            # Entry point — wires all modules together
    ├── config.js          # Env validation and exported config object
    ├── logger.js          # Winston console-only logger
    ├── auth.js            # bedrock-protocol MSA authentication
    ├── bot.js             # BotManager — client lifecycle, state, health tracking
    ├── movement.js        # Vec3-based movement, stuck detection
    ├── patrol.js          # Checkpoint A <-> B patrol loop
    ├── combat.js          # Hostile mob detection and attack
    ├── sleepLogic.js      # Night detection and bed usage
    ├── reconnect.js       # Exponential backoff reconnector
    ├── scheduler.js       # node-cron start/stop scheduling
    └── healthcheck.js     # HTTP health check server
```

---

## Environment Variables

All variables marked **required** must be set or the process will exit immediately with a clear error.

| Variable | Required | Default | Description |
|---|---|---|---|
| `SERVER_HOST` | **Yes** | — | Minecraft server hostname or IP |
| `SERVER_PORT` | **Yes** | — | Minecraft server port |
| `MICROSOFT_EMAIL` | **Yes** | — | Microsoft account email for the bot |
| `MICROSOFT_PASSWORD` | **Yes** | — | Microsoft account password |
| `START_TIME` | No | `0 22 * * *` | Cron expression — when the bot joins (10 PM) |
| `STOP_TIME` | No | `0 3 * * *` | Cron expression — when the bot leaves (3 AM) |
| `TIMEZONE` | No | `UTC` | IANA timezone name (e.g. `America/New_York`) |
| `BED_COORDINATES` | No | — | JSON `{"x":0,"y":0,"z":0}` — location of the bot's bed |
| `PORT` | No | `3000` | Port for the `/health` HTTP endpoint (Railway sets this automatically) |

---

## Local Development

### Prerequisites

- Node.js >= 18
- A dedicated Microsoft / Xbox account for the bot

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/codewithjoy9/Minecraft-bot-Camp.git
cd Minecraft-bot-Camp

# 2. Install dependencies
npm install

# 3. Create your .env file
cp .env.example .env
# Edit .env and fill in SERVER_HOST, SERVER_PORT, MICROSOFT_EMAIL, MICROSOFT_PASSWORD

# 4. Run the bot
npm start
```

### First-Time Authentication

On the first run (or after token expiry) the bot will print:

```
=== MICROSOFT AUTHENTICATION REQUIRED ===
Visit: https://microsoft.com/devicelogin
Enter code: XXXXXXXX
```

Open the URL in a browser, enter the code, and sign in with the bot account.

---

## Railway Deployment

### Step 1 — Connect Repository

1. Go to [railway.app](https://railway.app) and create a new project
2. Select **Deploy from GitHub repo** and choose `Minecraft-bot-Camp`
3. Railway will detect the `Procfile` and configure a **worker** service automatically

### Step 2 — Set Environment Variables

In the Railway project dashboard go to **Variables** and add:

| Key | Value |
|---|---|
| `SERVER_HOST` | Your server address |
| `SERVER_PORT` | Your server port |
| `MICROSOFT_EMAIL` | Bot account email |
| `MICROSOFT_PASSWORD` | Bot account password |
| `TIMEZONE` | e.g. `Asia/Kolkata` |
| `BED_COORDINATES` | e.g. `{"x":253,"y":71,"z":-247}` _(optional)_ |

Railway automatically injects `PORT` — do **not** set it manually.

### Step 3 — Deploy

Click **Deploy**. Railway runs `node src/main.js` via the `Procfile` worker definition.

> **Note on authentication**: Because Railway's filesystem is ephemeral, the MSA token cannot be persisted between restarts. On each cold start the bot requires a new device-code login. Complete the auth flow via the Railway log stream.

### Step 4 — Monitor

View live logs in the Railway dashboard under **Deployments > Logs**.

---

## Health Check Endpoint

The bot exposes a lightweight HTTP server for uptime monitoring.

```
GET /health
```

**Response:**

```json
{
  "status": "ok",
  "botActive": true,
  "state": "PATROLLING",
  "uptime": 3612.4
}
```

| Field | Description |
|---|---|
| `status` | Always `"ok"` while the process is alive |
| `botActive` | `true` if the bot is currently connected to the server |
| `state` | One of `IDLE`, `PATROLLING`, `COMBAT`, `SLEEPING` |
| `uptime` | Process uptime in seconds |

You can point a Railway health-check probe or an external uptime monitor (e.g. UptimeRobot) at this endpoint.

---

## Behaviour Details

| Behaviour | Detail |
|---|---|
| **Patrol** | Loops between `(250, 71, -250)` and `(290, 73, -166)` with 2-5 s pauses at each checkpoint |
| **Combat** | Attacks the nearest hostile within **6 blocks**; supports zombie, skeleton, creeper, spider, enderman, husk, drowned, zombie villager, witch, blaze, pillager, vindicator |
| **Sleep** | Walks to `BED_COORDINATES` when in-game time >= 13000 (nightfall); wakes automatically at dawn |
| **Reconnect** | Delays: 5 s, 10 s, 20 s, 40 s, 60 s (capped), up to 10 attempts |
| **Scheduling** | If the process starts during the 10 PM - 3 AM window, the bot joins immediately |

---

## License

MIT
