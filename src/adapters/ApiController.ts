import type { NotificationChannel } from "@domain/Notification/entities/NotificationChannel";
import { TokenStatus, type TokenVendingMachine } from "@tg-tokens-vending-machine/core";
import type { HttpReply, HttpRequest, HttpServer } from "./HttpServer";

type SendNotificationBody = {
	chatId: string;
	message: string;
};

export class ApiController<T> {
	constructor(
		private readonly tokensService: TokenVendingMachine,
		private readonly notificationChannel: NotificationChannel<T>,
		private readonly server: HttpServer,
	) {
		this.setupRoutes();
	}

	private async authenticateToken(request: HttpRequest, reply: HttpReply): Promise<void> {
		const authorization = request.headers.authorization;

		if (!authorization || typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
			reply.code(401).send({ error: "Authorization required" });
			return;
		}

		const token = authorization.substring(7);

		try {
			const status = await this.tokensService.tokenStatus(token);

			if (status === TokenStatus.NOT_FOUND) {
				reply.code(401).send({ error: "Invalid token" });
				return;
			}

			if (status === TokenStatus.EXPIRED) {
				reply.code(401).send({ error: "Token expired" });
				return;
			}
		} catch {
			reply.code(401).send({ error: "Invalid token" });
			return;
		}
	}

	private setupRoutes(): void {
		this.server.get("/health", async (_request, reply) => {
			reply.send({ status: "ok", timestamp: new Date().toISOString() });
		});

		this.server.post<SendNotificationBody>(
			"/api/notify",
			async (request, reply) => {
				const { chatId, message } = request.body;

				try {
					await this.notificationChannel.notify({
						message,
						targets: [chatId as T],
					});
					reply.send({ success: true, message: "Notification sent" });
				} catch (error) {
					reply.code(500).send({
						error: "Error sending notification",
						details: error instanceof Error ? error.message : "Unknown error",
					});
				}
			},
			{
				preHandler: this.authenticateToken.bind(this),
				schema: {
					body: {
						type: "object",
						required: ["chatId", "message"],
						properties: {
							chatId: { type: "string" },
							message: { type: "string" },
						},
					},
				},
			},
		);
	}
}
