import type { Token } from "../entities/Token";
import type { TokenRepository } from "./TokensRepository";

export enum TokenStatus {
	NOT_FOUND = "NOT_FOUND",
	EXPIRED = "EXPIRED",
	VALID = "VALID",
}

export class TokenService {
	constructor(private readonly tokenRepository: TokenRepository) {}

	async createToken(name: string, lifeTimeMs: number): Promise<Token> {
		return await this.tokenRepository.newToken(name, lifeTimeMs);
	}

	async validateToken(tokenValue: string): Promise<TokenStatus> {
		const token = await this.tokenRepository.byToken(tokenValue);
		if (!token) {
			return TokenStatus.NOT_FOUND;
		}

		const now = Date.now();
		if (token.createdAt + token.lifeTimeMs < now) {
			return TokenStatus.EXPIRED;
		}

		return TokenStatus.VALID;
	}

	async revokeToken(tokenValue: string): Promise<void> {
		await this.tokenRepository.revokeToken(tokenValue);
	}

	async allTokens(): Promise<Token[]> {
		return await this.tokenRepository.all();
	}
}
