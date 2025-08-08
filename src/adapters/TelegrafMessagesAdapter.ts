import type { TelegramMessages } from "@infrastructure/TelegramNotificationChannel/TelegramMessages";
import type { Telegraf } from "telegraf";

export class TelegrafMessagesAdapter implements TelegramMessages {
	constructor(private readonly bot: Telegraf) {}

	async send(chatId: string, message: string): Promise<void> {
		await this.bot.telegram.sendMessage(chatId, message);
	}
}
