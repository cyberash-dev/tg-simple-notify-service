module.exports = {
	preset: "ts-jest",
	testEnvironment: "node",
	roots: ["<rootDir>/src"],
	testMatch: ["**/*.test.ts"],
	collectCoverageFrom: ["src/**/*.ts", "!src/**/*.d.ts", "!src/index.ts", "!src/cli.ts"],
	moduleNameMapper: {
		"^@domain/(.*)$": "<rootDir>/src/domain/$1",
		"^@application/(.*)$": "<rootDir>/src/application/$1",
		"^@adapters/(.*)$": "<rootDir>/src/adapters/$1",
		"^@infrastructure/(.*)$": "<rootDir>/src/infrastructure/$1",
		"^@shared/(.*)$": "<rootDir>/src/types/$1",
	},
};
