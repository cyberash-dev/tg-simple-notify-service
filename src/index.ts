import "module-alias/register";

import { appConfig } from "./config";
import { TelegramNotifyService } from "./TelegramNotifyService";

async function main() {
	if (!appConfig.botToken) {
		console.error("Error: BOT_TOKEN is not specified in environment variables");
		process.exit(1);
	}

	if (!appConfig.adminTelegramId) {
		console.error("Error: ADMIN_TELEGRAM_ID is not specified in environment variables");
		process.exit(1);
	}

	const service = new TelegramNotifyService(appConfig);

	process.on("SIGINT", async () => {
		console.log("\nReceived SIGINT signal, stopping service...");
		await service.stop();
		process.exit(0);
	});

	process.on("SIGTERM", async () => {
		console.log("\nReceived SIGTERM signal, stopping service...");
		await service.stop();
		process.exit(0);
	});

	try {
		await service.start();
	} catch (error) {
		console.error("Critical error:", error);
		process.exit(1);
	}
}

main().catch(console.error);
