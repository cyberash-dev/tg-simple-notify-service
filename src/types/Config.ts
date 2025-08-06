export type Config = {
	botToken: string;
	adminTelegramId: string;
	apiPort: number;
	tokenLifetimeMs: number;
	sqliteDbPath?: string;
};
