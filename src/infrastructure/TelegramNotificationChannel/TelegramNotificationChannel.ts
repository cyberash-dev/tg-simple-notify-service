import type { Notification } from "@domain/Notification/entities/Notification";
import type { NotificationChannel } from "@domain/Notification/entities/NotificationChannel";
import type { TelegramMessages } from "./TelegramMessages";

export class TelegramNotificationChannel implements NotificationChannel<string> {
	constructor(private readonly telegramApi: TelegramMessages) {}

	async notify(notification: Notification<string>): Promise<void> {
		const promises = notification.targets.map((chatId) => this.telegramApi.send(chatId, notification.message));

		await Promise.all(promises);
	}
}
