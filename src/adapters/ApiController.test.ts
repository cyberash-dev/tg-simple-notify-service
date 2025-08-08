import { FakeNotificationChannel } from "@domain/Notification/entities/NotificationChannel";
import type { Config } from "@shared/Config";
import {
	FakeAllowedUsers,
	FakeTelegramBot,
	FakeTokensRepository,
	type Token,
	TokenVendingMachine,
} from "@tg-tokens-vending-machine/core";
import { ApiController } from "./ApiController";
import { FakeHttpServer } from "./HttpServer";

class ExtendedFakeTokenRepository extends FakeTokensRepository {
	private shouldThrowError = false;
	private errorMessage = "";

	async byToken(tokenValue: string): Promise<Token | undefined> {
		if (this.shouldThrowError) {
			throw new Error(this.errorMessage);
		}
		return super.byToken(tokenValue);
	}

	simulateError(errorMessage: string): void {
		this.shouldThrowError = true;
		this.errorMessage = errorMessage;
	}

	reset(): void {
		super.reset();
		this.shouldThrowError = false;
		this.errorMessage = "";
	}
}

describe("ApiController", () => {
	let _controller: ApiController<string>;
	let fakeHttpServer: FakeHttpServer;
	let tokensService: TokenVendingMachine;
	let fakeTokenRepository: ExtendedFakeTokenRepository;
	let fakeNotificationSending: FakeNotificationChannel;
	let config: Config;

	const VALID_TOKEN = "valid_token_123";
	const EXPIRED_TOKEN = "expired_token_456";
	const INVALID_TOKEN = "invalid_token_789";

	beforeEach(() => {
		config = {
			botToken: "test-bot-token",
			adminTelegramId: "123456789",
			apiPort: 3000,
			tokenLifetimeMs: 3600000,
		};

		fakeHttpServer = new FakeHttpServer();
		fakeTokenRepository = new ExtendedFakeTokenRepository();
		const fakeTelegramBot = new FakeTelegramBot();
		const allowedUsers = new FakeAllowedUsers();
		allowedUsers.addUser(123456789);
		tokensService = new TokenVendingMachine(fakeTelegramBot, allowedUsers, fakeTokenRepository);
		fakeNotificationSending = new FakeNotificationChannel();

		const validToken: Token = {
			name: "valid-token",
			token: VALID_TOKEN,
			createdAt: Date.now() - 1800000,
			lifeTimeMs: 3600000,
			ownerId: "123456789",
		};

		const expiredToken: Token = {
			name: "expired-token",
			token: EXPIRED_TOKEN,
			createdAt: Date.now() - 7200000,
			lifeTimeMs: 3600000,
			ownerId: "123456789",
		};

		fakeTokenRepository.setToken(validToken);
		fakeTokenRepository.setToken(expiredToken);

		_controller = new ApiController(tokensService, fakeNotificationSending, fakeHttpServer);
	});

	afterEach(() => {
		fakeHttpServer.reset();
		fakeTokenRepository.reset();
		fakeNotificationSending.reset();
	});

	describe("server lifecycle", () => {
		it("should start server on correct port", async () => {
			await fakeHttpServer.listen({
				port: config.apiPort,
				host: "0.0.0.0",
			});

			expect(fakeHttpServer.isServerListening()).toBe(true);
			expect(fakeHttpServer.getServerOptions()).toEqual({
				port: config.apiPort,
				host: "0.0.0.0",
			});
		});

		it("should stop server", async () => {
			await fakeHttpServer.listen({
				port: config.apiPort,
				host: "0.0.0.0",
			});
			await fakeHttpServer.close();

			expect(fakeHttpServer.isServerListening()).toBe(false);
		});

		it("should register all routes", () => {
			const routes = fakeHttpServer.getRoutes();

			expect(routes).toHaveLength(2);
			expect(routes.find((r) => r.method === "GET" && r.path === "/health")).toBeDefined();
			expect(routes.find((r) => r.method === "POST" && r.path === "/api/notify")).toBeDefined();
		});
	});

	describe("GET /health", () => {
		it("should return OK status", async () => {
			const responses = await fakeHttpServer.simulateRequest("GET", "/health");

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(200);
			expect(responses[0].payload).toEqual({
				status: "ok",
				timestamp: expect.any(String),
			});
		});

		it("should return ISO timestamp", async () => {
			const testDate = new Date("2024-01-01T12:00:00Z");
			jest.spyOn(Date.prototype, "toISOString").mockReturnValue(testDate.toISOString());

			const responses = await fakeHttpServer.simulateRequest("GET", "/health");

			expect(responses[0].payload).toEqual({
				status: "ok",
				timestamp: "2024-01-01T12:00:00.000Z",
			});

			(Date.prototype.toISOString as jest.Mock).mockRestore();
		});
	});

	describe("POST /api/notify - authentication", () => {
		it("should reject request without Authorization header", async () => {
			const responses = await fakeHttpServer.simulateRequest(
				"POST",
				"/api/notify",
				{},
				{ chatId: "123", message: "test" },
			);

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(401);
			expect(responses[0].payload).toEqual({ error: "Authorization required" });
		});

		it("should reject request with incorrect Authorization header format", async () => {
			const responses = await fakeHttpServer.simulateRequest(
				"POST",
				"/api/notify",
				{ authorization: "InvalidFormat token123" },
				{ chatId: "123", message: "test" },
			);

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(401);
			expect(responses[0].payload).toEqual({ error: "Authorization required" });
		});

		it("should reject request with invalid token", async () => {
			const responses = await fakeHttpServer.simulateRequest(
				"POST",
				"/api/notify",
				{ authorization: `Bearer ${INVALID_TOKEN}` },
				{ chatId: "123", message: "test" },
			);

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(401);
			expect(responses[0].payload).toEqual({ error: "Invalid token" });
		});

		it("should reject request with expired token", async () => {
			const responses = await fakeHttpServer.simulateRequest(
				"POST",
				"/api/notify",
				{ authorization: `Bearer ${EXPIRED_TOKEN}` },
				{ chatId: "123", message: "test" },
			);

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(401);
			expect(responses[0].payload).toEqual({ error: "Token expired" });
		});

		it("should accept request with valid token", async () => {
			const responses = await fakeHttpServer.simulateRequest(
				"POST",
				"/api/notify",
				{ authorization: `Bearer ${VALID_TOKEN}` },
				{ chatId: "123", message: "test message" },
			);

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(200);
			expect(responses[0].payload).toEqual({
				success: true,
				message: "Notification sent",
			});
		});
	});

	describe("POST /api/notify - notification sending", () => {
		const validHeaders = { authorization: `Bearer ${VALID_TOKEN}` };

		it("should send notification with correct parameters", async () => {
			const testChatId = "test_chat_123";
			const testMessage = "Test notification message";

			await fakeHttpServer.simulateRequest("POST", "/api/notify", validHeaders, {
				chatId: testChatId,
				message: testMessage,
			});

			const lastNotification = fakeNotificationSending.getLastNotification();
			expect(lastNotification).toBeDefined();
			expect(lastNotification?.chatId).toBe(testChatId);
			expect(lastNotification?.message).toBe(testMessage);
		});

		it("should handle error when sending notification", async () => {
			fakeNotificationSending.simulateError("Telegram API error");

			const responses = await fakeHttpServer.simulateRequest("POST", "/api/notify", validHeaders, {
				chatId: "123",
				message: "test",
			});

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(500);
			expect(responses[0].payload).toEqual({
				error: "Error sending notification",
				details: "Telegram API error",
			});
		});

		it("should handle unknown error when sending notification", async () => {
			fakeNotificationSending.simulateError("");
			jest.spyOn(fakeNotificationSending, "notify").mockRejectedValue("Non-Error object");

			const responses = await fakeHttpServer.simulateRequest("POST", "/api/notify", validHeaders, {
				chatId: "123",
				message: "test",
			});

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(500);
			expect(responses[0].payload).toEqual({
				error: "Error sending notification",
				details: "Unknown error",
			});

			(fakeNotificationSending.notify as jest.Mock).mockRestore();
		});
	});

	describe("token validation errors", () => {
		it("should handle error during token validation", async () => {
			fakeTokenRepository.simulateError("Database connection failed");

			const responses = await fakeHttpServer.simulateRequest(
				"POST",
				"/api/notify",
				{ authorization: `Bearer ${VALID_TOKEN}` },
				{ chatId: "123", message: "test" },
			);

			expect(responses).toHaveLength(1);
			expect(responses[0].statusCode).toBe(401);
			expect(responses[0].payload).toEqual({ error: "Invalid token" });
		});
	});

	describe("request body validation", () => {
		const validHeaders = { authorization: `Bearer ${VALID_TOKEN}` };

		it("should accept valid request body", async () => {
			const responses = await fakeHttpServer.simulateRequest("POST", "/api/notify", validHeaders, {
				chatId: "123",
				message: "Valid message",
			});

			expect(responses[0].statusCode).toBe(200);
		});

		it("should handle different types of chatId and message", async () => {
			const testCases = [
				{ chatId: "simple_id", message: "Simple message" },
				{ chatId: "chat_123", message: "Message with numbers 456" },
				{ chatId: "long_chat_id_with_underscores", message: "Very long message with multiple words and symbols!" },
			];

			for (const testCase of testCases) {
				fakeNotificationSending.reset();

				await fakeHttpServer.simulateRequest("POST", "/api/notify", validHeaders, testCase);

				const lastNotification = fakeNotificationSending.getLastNotification();
				expect(lastNotification).toBeDefined();
				expect(lastNotification?.chatId).toBe(testCase.chatId);
				expect(lastNotification?.message).toBe(testCase.message);
			}
		});
	});
});
