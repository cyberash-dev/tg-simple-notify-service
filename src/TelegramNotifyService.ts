import { ApiController } from "@adapters/ApiController";
import type { HttpServer } from "@adapters/HttpServer";
import { OnlyAdminUser } from "@adapters/OnlyAdminAllowed";
import { TelegrafMessagesAdapter } from "@adapters/TelegrafMessagesAdapter";
import { FastifyHttpServer } from "@application/FastifyHttpServer";
import { TelegramNotificationChannel } from "@infrastructure/TelegramNotificationChannel";
import type { Config } from "@shared/Config";
import { TokenVendingMachine } from "@tg-tokens-vending-machine/core";
import { SQLiteTokenRepository } from "@tg-tokens-vending-machine/sqlite-tokens-repository";
import { TelegrafBotAdapter } from "@tg-tokens-vending-machine/telegraf-bot-adapter";
import { Telegraf } from "telegraf";

export class TelegramNotifyService {
	private readonly tokenRepository?: SQLiteTokenRepository;
	private readonly telegrafBot: Telegraf;
	private readonly httpServer: HttpServer;

	constructor(private readonly config: Config) {
		if (config.sqliteDbPath) {
			this.tokenRepository = new SQLiteTokenRepository(config.sqliteDbPath);
		}

		this.telegrafBot = new Telegraf(config.botToken);
		this.httpServer = new FastifyHttpServer({ logger: true });

		const telegrafBot = new TelegrafBotAdapter(this.telegrafBot);
		const telegrafMessages = new TelegrafMessagesAdapter(this.telegrafBot);
		const notificationChannel = new TelegramNotificationChannel(telegrafMessages);
		const tokensService = new TokenVendingMachine(
			telegrafBot,
			new OnlyAdminUser(parseInt(config.adminTelegramId)),
			this.tokenRepository,
		);

		new ApiController<string>(tokensService, notificationChannel, this.httpServer);
	}

	async start(): Promise<void> {
		console.log("Starting Telegram Notify Service...");

		try {
			this.telegrafBot.launch();
			this.httpServer.listen({ port: this.config.apiPort, host: "0.0.0.0" });

			console.log("Service started successfully!");
			console.log(`- Telegram bot is active`);
			console.log(`- API available on port ${this.config.apiPort}`);
			console.log(`- Admin ID: ${this.config.adminTelegramId}`);
		} catch (error) {
			console.error("Service startup error:", error);
			throw error;
		}
	}

	async stop(): Promise<void> {
		console.log("Stopping service...");

		try {
			this.telegrafBot.stop();
			await this.httpServer.close();

			if (this.tokenRepository instanceof SQLiteTokenRepository) {
				this.tokenRepository.close();
			}

			console.log("Service stopped");
		} catch (error) {
			console.error("Error stopping service:", error);
		}
	}
}
