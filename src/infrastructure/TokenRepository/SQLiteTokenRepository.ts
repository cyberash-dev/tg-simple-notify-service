import Database = require("better-sqlite3");

import type { Token } from "@domain/Token/entities/Token";
import type { TokenRepository } from "@domain/Token/services/TokensRepository";
import type { RandomString } from "./RandomString";

export class SQLiteTokenRepository implements TokenRepository {
	private db: Database.Database;

	constructor(
		private readonly randomString: RandomString,
		dbPath: string = "tokens.db",
	) {
		this.db = new Database(dbPath);
		this.initDatabase();
	}

	private initDatabase(): void {
		const createTable = this.db.prepare(`
			CREATE TABLE IF NOT EXISTS tokens (
				name TEXT NOT NULL,
				token TEXT PRIMARY KEY,
				created_at INTEGER NOT NULL,
				life_time_ms INTEGER NOT NULL
			)
		`);
		createTable.run();
	}

	async newToken(name: string, lifeTimeMs: number): Promise<Token> {
		const token: Token = {
			name,
			token: this.randomString.next(),
			createdAt: Date.now(),
			lifeTimeMs,
		};

		const insert = this.db.prepare(`
			INSERT INTO tokens (name, token, created_at, life_time_ms)
			VALUES (?, ?, ?, ?)
		`);

		insert.run(token.name, token.token, token.createdAt, token.lifeTimeMs);
		return token;
	}

	async byToken(token: string): Promise<Token | undefined> {
		const select = this.db.prepare(`
			SELECT name, token, created_at as createdAt, life_time_ms as lifeTimeMs
			FROM tokens
			WHERE token = ?
		`);

		const result = select.get(token) as Token | undefined;
		return result;
	}

	async revokeToken(token: string): Promise<void> {
		const deleteStmt = this.db.prepare(`
			DELETE FROM tokens WHERE token = ?
		`);

		deleteStmt.run(token);
	}

	async all(): Promise<Token[]> {
		const selectAll = this.db.prepare(`
			SELECT name, token, created_at as createdAt, life_time_ms as lifeTimeMs
			FROM tokens
		`);

		const results = selectAll.all() as Token[];
		return results;
	}

	close(): void {
		this.db.close();
	}
}
