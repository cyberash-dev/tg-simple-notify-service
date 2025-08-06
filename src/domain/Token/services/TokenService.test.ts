import type { Token } from "../entities/Token";
import { TokenService, TokenStatus } from "./TokenService";
import { FakeTokenRepository } from "./TokensRepository";

describe("TokenService", () => {
	let tokenService: TokenService;
	let fakeTokenRepository: FakeTokenRepository;

	beforeEach(() => {
		fakeTokenRepository = new FakeTokenRepository();
		tokenService = new TokenService(fakeTokenRepository);
	});

	describe("createToken", () => {
		it("should create token through repository", async () => {
			const result = await tokenService.createToken("test-token", 3600000);

			expect(result.name).toBe("test-token");
			expect(result.lifeTimeMs).toBe(3600000);
			expect(result.token).toBe("token_1");
			expect(typeof result.createdAt).toBe("number");
		});
	});

	describe("validateToken", () => {
		it("should return NOT_FOUND when token is not found", async () => {
			const result = await tokenService.validateToken("nonexistent");

			expect(result).toBe(TokenStatus.NOT_FOUND);
		});

		it("should return EXPIRED when token has expired", async () => {
			const expiredToken: Token = {
				name: "test-token",
				token: "expired_token",
				createdAt: Date.now() - 7200000,
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(expiredToken);

			const result = await tokenService.validateToken("expired_token");

			expect(result).toBe(TokenStatus.EXPIRED);
		});

		it("should return VALID when token is valid", async () => {
			const validToken: Token = {
				name: "test-token",
				token: "valid_token",
				createdAt: Date.now() - 1800000,
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(validToken);

			const result = await tokenService.validateToken("valid_token");

			expect(result).toBe(TokenStatus.VALID);
		});

		it("should correctly handle token expiration edge case", async () => {
			const borderlineToken: Token = {
				name: "test-token",
				token: "borderline_token",
				createdAt: Date.now() - 3600001,
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(borderlineToken);

			const result = await tokenService.validateToken("borderline_token");

			expect(result).toBe(TokenStatus.EXPIRED);
		});

		it("should return VALID for token on the verge of expiration but still valid", async () => {
			const almostExpiredToken: Token = {
				name: "test-token",
				token: "almost_expired_token",
				createdAt: Date.now() - 3599999,
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(almostExpiredToken);

			const result = await tokenService.validateToken("almost_expired_token");

			expect(result).toBe(TokenStatus.VALID);
		});
	});

	describe("revokeToken", () => {
		it("should revoke token through repository", async () => {
			const token: Token = {
				name: "test-token",
				token: "token_to_revoke",
				createdAt: Date.now(),
				lifeTimeMs: 3600000,
			};

			fakeTokenRepository.setToken(token);

			expect(await fakeTokenRepository.byToken("token_to_revoke")).toBeTruthy();

			await tokenService.revokeToken("token_to_revoke");

			expect(await fakeTokenRepository.byToken("token_to_revoke")).toBeUndefined();
		});

		it("should correctly handle revocation of non-existent token", async () => {
			await expect(tokenService.revokeToken("nonexistent_token")).resolves.not.toThrow();
		});
	});
});
