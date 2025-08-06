import type { Token } from "@domain/Token/entities/Token";
import type { TokenRepository } from "@domain/Token/services/TokensRepository";
import type { RandomString } from "./RandomString";

export class InMemoryTokenRepository implements TokenRepository {
	private tokens = new Map<string, Token>();

	constructor(private readonly randomString: RandomString) {}

	async newToken(name: string, lifeTimeMs: number): Promise<Token> {
		const token: Token = {
			name,
			token: this.randomString.next(),
			createdAt: Date.now(),
			lifeTimeMs,
		};

		this.tokens.set(token.token, token);
		return token;
	}

	async byToken(token: string): Promise<Token | undefined> {
		return this.tokens.get(token);
	}

	async revokeToken(token: string): Promise<void> {
		this.tokens.delete(token);
	}

	async all(): Promise<Token[]> {
		return Array.from(this.tokens.values());
	}
}
