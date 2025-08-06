import type { RandomString } from "./RandomString";
import { SQLiteTokenRepository } from "./SQLiteTokenRepository";

class FakeRandomString implements RandomString {
	// biome-ignore lint/correctness/noUnusedPrivateClassMembers: used in next() method
	private counter = 0;

	next(): string {
		return `test_token_${++this.counter}`;
	}
}

describe("SQLiteTokenRepository", () => {
	let repository: SQLiteTokenRepository;
	let randomString: RandomString;

	beforeEach(() => {
		randomString = new FakeRandomString();
		repository = new SQLiteTokenRepository(randomString, ":memory:");
	});

	afterEach(() => {
		repository.close();
	});

	it("should create and retrieve token", async () => {
		const token = await repository.newToken("test", 1000);

		expect(token.name).toBe("test");
		expect(token.token).toBe("test_token_1");
		expect(token.lifeTimeMs).toBe(1000);
		expect(typeof token.createdAt).toBe("number");

		const retrieved = await repository.byToken(token.token);
		expect(retrieved).toEqual(token);
	});

	it("should return undefined for non-existent token", async () => {
		const result = await repository.byToken("non_existent");
		expect(result).toBeUndefined();
	});

	it("should revoke token", async () => {
		const token = await repository.newToken("test", 1000);

		await repository.revokeToken(token.token);

		const retrieved = await repository.byToken(token.token);
		expect(retrieved).toBeUndefined();
	});

	it("should return all tokens", async () => {
		const token1 = await repository.newToken("test1", 1000);
		const token2 = await repository.newToken("test2", 2000);

		const all = await repository.all();

		expect(all).toHaveLength(2);
		expect(all).toContainEqual(token1);
		expect(all).toContainEqual(token2);
	});

	it("should handle empty repository", async () => {
		const all = await repository.all();
		expect(all).toHaveLength(0);
	});
});
