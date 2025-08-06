export type TelegramUser = {
	id: number;
};

export type TelegramMessage = {
	text: string;
};

export type TelegramContext = {
	from?: TelegramUser;
	message: TelegramMessage;
	reply(text: string, options?: { parse_mode?: string }): Promise<void>;
};

export type CommandHandler = (ctx: TelegramContext) => Promise<void>;
export type MessageHandler = (ctx: TelegramContext) => Promise<void>;

export type TelegramBot = {
	start(handler: CommandHandler): void;
	command(command: string, handler: CommandHandler): void;
	on(event: "message", handler: MessageHandler): void;
	launch(): Promise<void>;
	stop(): void;
};

export class FakeTelegramBot implements TelegramBot {
	private startHandler?: CommandHandler;
	private commandHandlers = new Map<string, CommandHandler>();
	private messageHandler?: MessageHandler;
	private isLaunched = false;
	private isStopped = false;

	start(handler: CommandHandler): void {
		this.startHandler = handler;
	}

	command(command: string, handler: CommandHandler): void {
		this.commandHandlers.set(command, handler);
	}

	on(_event: "message", handler: MessageHandler): void {
		this.messageHandler = handler;
	}

	async launch(): Promise<void> {
		this.isLaunched = true;
	}

	stop(): void {
		this.isStopped = true;
	}

	async simulateStart(userId: number): Promise<string[]> {
		const replies: string[] = [];
		const context = this.createMockContext(userId, "/start", replies);

		if (this.startHandler) {
			await this.startHandler(context);
		}

		return replies;
	}

	async simulateCommand(command: string, userId: number, text?: string): Promise<string[]> {
		const replies: string[] = [];
		const context = this.createMockContext(userId, text || `/${command}`, replies);

		const handler = this.commandHandlers.get(command);
		if (handler) {
			await handler(context);
		}

		return replies;
	}

	async simulateMessage(userId: number, text: string): Promise<string[]> {
		const replies: string[] = [];
		const context = this.createMockContext(userId, text, replies);

		if (this.messageHandler) {
			await this.messageHandler(context);
		}

		return replies;
	}

	isLaunchedStatus(): boolean {
		return this.isLaunched;
	}

	isStoppedStatus(): boolean {
		return this.isStopped;
	}

	private createMockContext(userId: number, text: string, replies: string[]): TelegramContext {
		const user: TelegramUser = { id: userId };
		const message: TelegramMessage = { text };

		return {
			from: user,
			message,
			reply: async (replyText: string) => {
				replies.push(replyText);
			},
		};
	}
}
