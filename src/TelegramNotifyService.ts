import { ApiController } from "@adapters/controllers/ApiController";
import { TelegramBotController } from "@adapters/controllers/TelegramBotController";
import type { HttpServer } from "@adapters/HttpServer";
import { RandomUUID } from "@adapters/RandomUUID";
import { FastifyHttpServer } from "@application/FastifyHttpServer";
import { TelegrafBot } from "@application/TelegrafBot";
import { TokenService } from "@domain/Token/services/TokenService";
import { TelegramNotificationChannel } from "@infrastructure/TelegramNotificationChannel";
import { InMemoryTokenRepository, SQLiteTokenRepository } from "@infrastructure/TokenRepository";
import type { TokenRepository } from "@domain/Token/services/TokensRepository";
import type { Config } from "@shared/Config";
import { Telegraf } from "telegraf";

export class TelegramNotifyService {
	private readonly tokenRepository: TokenRepository;
	private readonly telegramBot: TelegrafBot;
	private readonly notificationChannel: TelegramNotificationChannel;
	private readonly tokenService: TokenService;
	private readonly httpServer: HttpServer;

	constructor(private readonly config: Config) {
		const randomStrings = new RandomUUID();
		
		if (config.sqliteDbPath) {
			this.tokenRepository = new SQLiteTokenRepository(randomStrings, config.sqliteDbPath);
		} else {
			this.tokenRepository = new InMemoryTokenRepository(randomStrings);
		}
		
		this.tokenService = new TokenService(this.tokenRepository);

		const telegrafBot = new Telegraf(config.botToken);
		this.telegramBot = new TelegrafBot(telegrafBot);

		new TelegramBotController(config, this.tokenService, this.telegramBot);
		this.notificationChannel = new TelegramNotificationChannel(this.telegramBot);

		this.httpServer = new FastifyHttpServer({ logger: true });
		new ApiController<string>(this.tokenService, this.notificationChannel, this.httpServer);
	}

	async start(): Promise<void> {
		console.log("Starting Telegram Notify Service...");

		try {
			this.telegramBot.launch();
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
			this.telegramBot.stop();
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
