# Telegram Simple Notify Service

🚀 **Dead simple Telegram notification service** with REST API - deploy in minutes, not hours!

A lightweight, production-ready service that lets you send Telegram notifications via REST API with minimal setup.

## ✨ Why This Service?

- **Zero configuration hassle** - Just set 4 environment variables and you're ready
- **Instant deployment** - Docker, PM2, or Node.js - choose your preferred method
- **Secure by design** - Token-based authentication with automatic expiration
- **Minimal dependencies** - Only what you actually need

## 🚀 Quick Start (60 seconds)

### Option 1: Docker (Recommended)

```bash
# 1. Clone and create environment
git clone <repository-url>
cd tg-simple-notify-service
cp .env.example .env

# 2. Edit .env with your bot token and admin ID
# 3. Start with Docker
docker-compose up -d
```

### Option 2: Node.js

```bash
# 1. Install and build
npm install
npm run build

# 2. Start production server
npm start
```

## ⚙️ Environment Setup

Create `.env` file with these 4 variables:

```env
BOT_TOKEN=your_bot_token_from_botfather
ADMIN_TELEGRAM_ID=your_telegram_user_id
API_PORT=3000
TOKEN_LIFETIME_MS=86400000
SQLITE_DB_PATH=/app/data/tokens.db
```

### Getting your credentials:

1. **BOT_TOKEN**: Message [@BotFather](https://t.me/botfather) → `/newbot` → follow instructions
2. **ADMIN_TELEGRAM_ID**: Message [@userinfobot](https://t.me/userinfobot) → copy your ID
3. **API_PORT**: Any available port (default: 3000)
4. **TOKEN_LIFETIME_MS**: Token expiration in milliseconds (default: 24 hours)
5. **SQLITE_DB_PATH** *(optional)*: Path to SQLite database file for persistent token storage. If not set, uses in-memory storage (tokens lost on restart)

## 📱 Usage

### 1. Get API Token

1. Start a chat with your bot in Telegram
2. Send `/start` to initialize
3. Send `/token` to generate your API token

### 2. Send Notifications

```bash
curl -X POST http://localhost:3000/api/notify \
  -H "Authorization: Bearer YOUR_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "@your_username",
    "message": "Hello from your notification service!"
  }'
```

## 🔌 API Reference

### `POST /api/notify`

Send notification to Telegram chat.

**Headers:**
```
Authorization: Bearer <your-api-token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "chatId": "string",     // Telegram chat ID or @username
  "message": "string"     // Your notification message
}
```

**Responses:**
- `200` - Notification sent successfully
- `401` - Invalid or expired token
- `400` - Invalid request format
- `500` - Delivery failed

### `GET /health`

Service health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 💾 Token Storage

Service supports two modes for token storage:

### In-Memory (Default)
- Fast access
- Tokens lost on service restart
- No additional setup required

### SQLite Database (Recommended for Production)
- Persistent token storage
- Tokens survive service restarts
- Set `SQLITE_DB_PATH` environment variable

## 🐳 Deployment Options

### Docker (Production)

```bash
# Using docker-compose (recommended) - includes SQLite persistence
docker-compose up -d

# Or with Docker directly
docker build -t tg-notify-service .
docker run -d --env-file .env -p 3000:3000 tg-notify-service
```

### PM2 (Node.js)

```bash
npm run build
npm start                # Uses PM2 runtime
# or
npm run start:pm2        # Starts PM2 daemon
```

### Direct Node.js

```bash
npm run build
npm run start:node
```

### Development

```bash
npm run dev              # Watch mode with tsx
```

## 🤖 Bot Commands

- `/start` - Initialize bot and get welcome message
- `/token` - Generate new API token (expires old ones)
