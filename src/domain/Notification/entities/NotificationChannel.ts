import type { Notification } from "./Notification";

export type NotificationChannel<T> = {
	notify(notification: Notification<T>): Promise<void>;
};

export class FakeNotificationChannel implements NotificationChannel<string> {
	private lastNotification: Notification<string> | null = null;
	private shouldThrowError = false;
	private errorMessage = "";

	async notify(notification: Notification<string>): Promise<void> {
		if (this.shouldThrowError) {
			throw new Error(this.errorMessage);
		}
		this.lastNotification = notification;
	}

	async execute(chatId: string, message: string): Promise<void> {
		await this.notify({ message, targets: [chatId] });
	}

	getLastNotification(): { chatId: string; message: string } | undefined {
		if (!this.lastNotification) return undefined;
		return {
			chatId: this.lastNotification.targets[0],
			message: this.lastNotification.message,
		};
	}

	simulateError(errorMessage: string): void {
		this.shouldThrowError = true;
		this.errorMessage = errorMessage;
	}

	reset(): void {
		this.lastNotification = null;
		this.shouldThrowError = false;
		this.errorMessage = "";
	}
}
