import type { TokenService } from "@domain/Token/services/TokenService";
import type { Config } from "@shared/Config";
import type { TelegramBot } from "../TelegramBot";

export class TelegramBotController {
	constructor(
		private readonly config: Config,
		private readonly tokenService: TokenService,
		private readonly bot: TelegramBot,
	) {
		this.setupHandlers();
	}

	private setupHandlers(): void {
		this.bot.start(async (ctx) => {
			if (ctx.from?.id.toString() !== this.config.adminTelegramId) {
				await ctx.reply("Access denied. You are not an administrator.");
				return;
			}

			await ctx.reply("Welcome! Use /token to get a new API token.");
		});

		this.bot.command("token", async (ctx) => {
			if (ctx.from?.id.toString() !== this.config.adminTelegramId) {
				await ctx.reply("Access denied. You are not an administrator.");
				return;
			}

			try {
				const token = await this.tokenService.createToken(`admin-${Date.now()}`, this.config.tokenLifetimeMs);

				const expiresAt = new Date(token.createdAt + token.lifeTimeMs);
				await ctx.reply(
					`Your new API token:\n\`${token.token}\`\n\nToken is valid until: ${expiresAt.toLocaleString()}`,
					{ parse_mode: "Markdown" },
				);
			} catch (e: unknown) {
				console.error(e);
				await ctx.reply("Error creating token. Please try again later.");
			}
		});

		this.bot.command("tokens", async (ctx) => {
			if (ctx.from?.id.toString() !== this.config.adminTelegramId) {
				await ctx.reply("Access denied. You are not an administrator.");
				return;
			}

			try {
				const tokens = await this.tokenService.allTokens();

				if (tokens.length === 0) {
					await ctx.reply("No tokens found.");
					return;
				}

				const now = Date.now();
				const tokensList = tokens
					.map((token, index) => {
						const isExpired = token.createdAt + token.lifeTimeMs < now;
						const expiresAt = new Date(token.createdAt + token.lifeTimeMs);
						const status = isExpired ? "❌ Expired" : "✅ Valid";

						return (
							`${index + 1}. **${token.name}**\n` +
							`   Token: \`${token.token}\`\n` +
							`   Status: ${status}\n` +
							`   Expires: ${expiresAt.toLocaleString()}\n`
						);
					})
					.join("\n");

				await ctx.reply(`**All tokens:**\n\n${tokensList}`, { parse_mode: "Markdown" });
			} catch (e: unknown) {
				console.error(e);
				await ctx.reply("Error getting tokens. Please try again later.");
			}
		});

		this.bot.command("revoke", async (ctx) => {
			if (ctx.from?.id.toString() !== this.config.adminTelegramId) {
				await ctx.reply("Access denied. You are not an administrator.");
				return;
			}

			const args = ctx.message.text.split(" ");
			if (args.length !== 2) {
				await ctx.reply("Usage: /revoke <token_value>\nExample: /revoke abc123def456");
				return;
			}

			const tokenValue = args[1];

			try {
				await this.tokenService.revokeToken(tokenValue);
				await ctx.reply(`Token \`${tokenValue}\` has been revoked.`, { parse_mode: "Markdown" });
			} catch (e: unknown) {
				console.error(e);
				await ctx.reply("Error revoking token. Please try again later.");
			}
		});

		this.bot.on("message", async (ctx) => {
			if (ctx.from?.id.toString() !== this.config.adminTelegramId) {
				await ctx.reply("Access denied. You are not an administrator.");
				return;
			}

			await ctx.reply(
				"Use commands:\n/start - greeting\n/token - get a new API token\n/tokens - list all tokens\n/revoke <token> - revoke a token",
			);
		});
	}
}
