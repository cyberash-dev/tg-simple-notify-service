import type { Token } from "../../domain/Token/entities/Token";
import { TokenService } from "../../domain/Token/services/TokenService";
import { FakeTokenRepository } from "../../domain/Token/services/TokensRepository";
import type { Config } from "../../types/Config";
import { FakeTelegramBot } from "../TelegramBot";
import { TelegramBotController } from "./TelegramBotController";

class ExtendedFakeTokenRepository extends FakeTokenRepository {
	private shouldThrowError = false;
	private errorMessage = "";

	async newToken(name: string, lifeTimeMs: number): Promise<Token> {
		if (this.shouldThrowError) {
			throw new Error(this.errorMessage);
		}
		return super.newToken(name, lifeTimeMs);
	}

	async revokeToken(tokenValue: string): Promise<void> {
		if (this.shouldThrowError) {
			throw new Error(this.errorMessage);
		}
		return super.revokeToken(tokenValue);
	}

	async all(): Promise<Token[]> {
		if (this.shouldThrowError) {
			throw new Error(this.errorMessage);
		}
		return super.all();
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

describe("TelegramBotController", () => {
	let _controller: TelegramBotController;
	let fakeBot: FakeTelegramBot;
	let tokenService: TokenService;
	let fakeTokenRepository: ExtendedFakeTokenRepository;
	let config: Config;

	const ADMIN_ID = 123456789;
	const NON_ADMIN_ID = 987654321;

	beforeEach(() => {
		config = {
			botToken: "test-bot-token",
			adminTelegramId: ADMIN_ID.toString(),
			apiPort: 3000,
			tokenLifetimeMs: 3600000,
		};

		fakeBot = new FakeTelegramBot();
		fakeTokenRepository = new ExtendedFakeTokenRepository();
		tokenService = new TokenService(fakeTokenRepository);
		_controller = new TelegramBotController(config, tokenService, fakeBot);
	});

	describe("start command", () => {
		it("should greet admin", async () => {
			const replies = await fakeBot.simulateStart(ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Welcome! Use /token to get a new API token.");
		});

		it("should deny access to non-admin", async () => {
			const replies = await fakeBot.simulateStart(NON_ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Access denied. You are not an administrator.");
		});
	});

	describe("token command", () => {
		it("should create token for admin", async () => {
			const replies = await fakeBot.simulateCommand("token", ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toContain("Your new API token:");
			expect(replies[0]).toContain("token_1");
			expect(replies[0]).toContain("Token is valid until:");
		});

		it("should reject token creation for non-admin", async () => {
			const replies = await fakeBot.simulateCommand("token", NON_ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Access denied. You are not an administrator.");
		});

		it("should handle error when creating token", async () => {
			fakeTokenRepository.simulateError("Database connection failed");

			const replies = await fakeBot.simulateCommand("token", ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Error creating token. Please try again later.");
		});
	});

	describe("tokens command", () => {
		it("should show empty token list", async () => {
			const replies = await fakeBot.simulateCommand("tokens", ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("No tokens found.");
		});

		it("should show list of existing tokens", async () => {
			const validToken: Token = {
				name: "test-token-1",
				token: "valid_token_123",
				createdAt: Date.now() - 1800000,
				lifeTimeMs: 3600000,
			};

			const expiredToken: Token = {
				name: "test-token-2",
				token: "expired_token_456",
				createdAt: Date.now() - 7200000,
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(validToken);
			fakeTokenRepository.setToken(expiredToken);

			const replies = await fakeBot.simulateCommand("tokens", ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toContain("**All tokens:**");
			expect(replies[0]).toContain("test-token-1");
			expect(replies[0]).toContain("valid_token_123");
			expect(replies[0]).toContain("✅ Valid");
			expect(replies[0]).toContain("test-token-2");
			expect(replies[0]).toContain("expired_token_456");
			expect(replies[0]).toContain("❌ Expired");
		});

		it("should deny access to non-admin", async () => {
			const replies = await fakeBot.simulateCommand("tokens", NON_ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Access denied. You are not an administrator.");
		});

		it("should handle error when getting tokens", async () => {
			fakeTokenRepository.simulateError("Database error");

			const replies = await fakeBot.simulateCommand("tokens", ADMIN_ID);

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Error getting tokens. Please try again later.");
		});
	});

	describe("revoke command", () => {
		it("should revoke token for admin", async () => {
			const token: Token = {
				name: "test-token",
				token: "token_to_revoke",
				createdAt: Date.now(),
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(token);

			const replies = await fakeBot.simulateCommand("revoke", ADMIN_ID, "/revoke token_to_revoke");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Token `token_to_revoke` has been revoked.");
		});

		it("should show usage with incorrect arguments", async () => {
			const replies = await fakeBot.simulateCommand("revoke", ADMIN_ID, "/revoke");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Usage: /revoke <token_value>\nExample: /revoke abc123def456");
		});

		it("should show usage with too many arguments", async () => {
			const replies = await fakeBot.simulateCommand("revoke", ADMIN_ID, "/revoke token1 token2 token3");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Usage: /revoke <token_value>\nExample: /revoke abc123def456");
		});

		it("should deny access to non-admin", async () => {
			const replies = await fakeBot.simulateCommand("revoke", NON_ADMIN_ID, "/revoke some_token");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Access denied. You are not an administrator.");
		});

		it("should handle error when revoking token", async () => {
			fakeTokenRepository.simulateError("Database connection failed");

			const replies = await fakeBot.simulateCommand("revoke", ADMIN_ID, "/revoke some_token");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Error revoking token. Please try again later.");
		});
	});

	describe("message handler", () => {
		it("should show help to admin", async () => {
			const replies = await fakeBot.simulateMessage(ADMIN_ID, "Hello, bot!");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe(
				"Use commands:\n/start - greeting\n/token - get a new API token\n/tokens - list all tokens\n/revoke <token> - revoke a token",
			);
		});

		it("should deny access to non-admin", async () => {
			const replies = await fakeBot.simulateMessage(NON_ADMIN_ID, "Hello, bot!");

			expect(replies).toHaveLength(1);
			expect(replies[0]).toBe("Access denied. You are not an administrator.");
		});
	});

	describe("access control", () => {
		it("should correctly check admin ID as string", async () => {
			const newConfig: Config = {
				...config,
				adminTelegramId: "999888777",
			};

			const _newController = new TelegramBotController(newConfig, tokenService, fakeBot);

			const adminReplies = await fakeBot.simulateStart(999888777);
			const nonAdminReplies = await fakeBot.simulateStart(111222333);

			expect(adminReplies[0]).toBe("Welcome! Use /token to get a new API token.");
			expect(nonAdminReplies[0]).toBe("Access denied. You are not an administrator.");
		});
	});

	describe("token formatting", () => {
		it("should correctly format token expiration date", async () => {
			const testDate = new Date("2024-01-01T12:00:00Z");
			jest.spyOn(Date, "now").mockReturnValue(testDate.getTime());

			const replies = await fakeBot.simulateCommand("token", ADMIN_ID);

			expect(replies[0]).toContain("Token is valid until:");
			expect(replies[0]).toContain("2024");

			(Date.now as jest.Mock).mockRestore();
		});
	});
});
