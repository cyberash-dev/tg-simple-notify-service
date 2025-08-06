export type TelegramMessages = {
	send(chatId: string, message: string): Promise<void>;
};

export class FakeTelegramMessages implements TelegramMessages {
	private sentMessages: Array<{ chatId: string; message: string }> = [];
	private shouldThrowError = false;
	private errorMessage = "";

	async send(chatId: string, message: string): Promise<void> {
		if (this.shouldThrowError) {
			throw new Error(this.errorMessage);
		}

		this.sentMessages.push({ chatId, message });
	}

	getSentMessages(): Array<{ chatId: string; message: string }> {
		return [...this.sentMessages];
	}

	reset(): void {
		this.sentMessages = [];
		this.shouldThrowError = false;
		this.errorMessage = "";
	}

	simulateError(errorMessage: string): void {
		this.shouldThrowError = true;
		this.errorMessage = errorMessage;
	}
}
