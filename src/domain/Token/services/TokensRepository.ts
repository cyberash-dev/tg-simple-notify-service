import type { Token } from "../entities/Token";

export type TokenRepository = {
	newToken(name: string, lifeTimeMs: number): Promise<Token>;
	byToken(token: string): Promise<Token | undefined>;
	revokeToken(token: string): Promise<void>;
	all(): Promise<Token[]>;
};

export class FakeTokenRepository implements TokenRepository {
	private tokens: Map<string, Token> = new Map();
	// biome-ignore lint/correctness/noUnusedPrivateClassMembers: because it's a fake repository
	private counter = 0;

	async newToken(name: string, lifeTimeMs: number): Promise<Token> {
		const token: Token = {
			name,
			token: `token_${++this.counter}`,
			createdAt: Date.now(),
			lifeTimeMs,
		};
		this.tokens.set(token.token, token);
		return token;
	}

	async byToken(tokenValue: string): Promise<Token | undefined> {
		return this.tokens.get(tokenValue);
	}

	async revokeToken(tokenValue: string): Promise<void> {
		this.tokens.delete(tokenValue);
	}

	reset(): void {
		this.tokens.clear();
		this.counter = 0;
	}

	setToken(token: Token): void {
		this.tokens.set(token.token, token);
	}

	async all(): Promise<Token[]> {
		return Array.from(this.tokens.values());
	}
}
