import type { Config } from "@shared/Config";
import { config } from "dotenv";

config();

export const appConfig: Config = {
	botToken: process.env.BOT_TOKEN || "",
	adminTelegramId: process.env.ADMIN_TELEGRAM_ID || "",
	apiPort: parseInt(process.env.API_PORT || "3000"),
	tokenLifetimeMs: parseInt(process.env.TOKEN_LIFETIME_MS || "86400000"),
	sqliteDbPath: process.env.SQLITE_DB_PATH,
};
