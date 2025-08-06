#!/usr/bin/env node

import { Command } from "commander";
import { config } from "dotenv";

config();

type CliOptions = {
	host: string;
	token: string;
	message?: string;
	chatId?: string;
};

const DEFAULT_HOST = "localhost:3000";
const DEFAULT_TOKEN = process.env.API_TOKEN || "";

const program = new Command();

program.name("tg-notify-cli").description("CLI for sending notifications via Telegram Notify Service").version("1.0.0");

program
	.argument("[message]", "message text to send")
	.argument("[chatId]", "chat or user ID in Telegram")
	.option("-H, --host <host>", `API server host (default: ${DEFAULT_HOST})`, DEFAULT_HOST)
	.option("-t, --token <token>", "API token for authentication", DEFAULT_TOKEN)
	.option("-m, --message <message>", "message text to send")
	.option("-c, --chat-id <chatId>", "chat or user ID in Telegram")
	.addHelpText(
		"after",
		`
EXAMPLES:
  $ tg-notify-cli "Hello world!" "123456789"
  $ tg-notify-cli --host "api.example.com:8080" --token "abc123" "Test" "987654321"
  $ tg-notify-cli -m "Message" -c "123456789" -H "localhost:3001"

ENVIRONMENT VARIABLES:
  API_TOKEN       Token for API authentication
`,
	)
	.action(async (messageArg: string | undefined, chatIdArg: string | undefined, options: CliOptions) => {
		const message = options.message || messageArg;
		const chatId = options.chatId || chatIdArg;

		if (!message) {
			console.error("Error: Message is required");
			program.help();
			return;
		}

		if (!chatId) {
			console.error("Error: Chat ID is required");
			program.help();
			return;
		}

		if (!options.token) {
			console.error("Error: Token is required. Specify via --token or set API_TOKEN environment variable");
			process.exit(1);
		}

		await sendNotification({
			host: options.host,
			token: options.token,
			message,
			chatId,
		});
	});

type NotificationArgs = {
	host: string;
	token: string;
	message: string;
	chatId: string;
};

async function sendNotification(args: NotificationArgs): Promise<void> {
	const url = `http://${args.host}/api/notify`;

	const body = {
		chatId: args.chatId,
		message: args.message,
	};

	const headers = {
		"Content-Type": "application/json",
		Authorization: `Bearer ${args.token}`,
	};

	try {
		console.log(`Sending notification to ${url}...`);
		console.log(`Chat ID: ${args.chatId}`);
		console.log(`Message: ${args.message}`);

		const response = await fetch(url, {
			method: "POST",
			headers,
			body: JSON.stringify(body),
		});

		if (!response.ok) {
			const errorData = (await response.json().catch(() => ({}))) as { error?: string };
			throw new Error(`HTTP ${response.status}: ${errorData.error || response.statusText}`);
		}

		const result = (await response.json()) as { message?: string };
		console.log("✅ Success:", result.message || "Notification sent");
	} catch (error) {
		if (error instanceof Error) {
			console.error("❌ Error:", error.message);
		} else {
			console.error("❌ Unknown error:", error);
		}
		process.exit(1);
	}
}

program.parse();
