import type { CommandHandler, MessageHandler, TelegramBot, TelegramContext } from "@adapters/TelegramBot";
import type { TelegramMessages } from "@infrastructure/TelegramNotificationChannel";
import type { Context, Telegraf } from "telegraf";

export class TelegrafBot implements TelegramBot, TelegramMessages {
	constructor(private readonly bot: Telegraf) {}

	async send(chatId: string, message: string): Promise<void> {
		await this.bot.telegram.sendMessage(chatId, message);
	}

	start(handler: CommandHandler): void {
		this.bot.start(async (ctx) => {
			const context = this.adaptContext(ctx);
			await handler(context);
		});
	}

	command(command: string, handler: CommandHandler): void {
		this.bot.command(command, async (ctx) => {
			const context = this.adaptContext(ctx);
			await handler(context);
		});
	}

	on(event: "message", handler: MessageHandler): void {
		this.bot.on(event, async (ctx) => {
			const context = this.adaptContext(ctx);
			await handler(context);
		});
	}

	async launch(): Promise<void> {
		await this.bot.launch();
	}

	stop(): void {
		this.bot.stop();
	}

	private adaptContext(telegrafCtx: Context): TelegramContext {
		const messageText = telegrafCtx.message && "text" in telegrafCtx.message ? telegrafCtx.message.text : "";
		return {
			from: telegrafCtx.from ? { id: telegrafCtx.from.id } : undefined,
			message: { text: messageText },
			reply: async (text: string, options?: { parse_mode?: "HTML" | "Markdown" | "MarkdownV2" }) => {
				await telegrafCtx.reply(text, options);
			},
		};
	}
}
