import type { AllowedUsers } from "@tg-tokens-vending-machine/core";

export class OnlyAdminUser implements AllowedUsers {
	constructor(private readonly adminId: number) {}

	async contains(telegramId: number): Promise<boolean> {
		return telegramId === this.adminId;
	}
}
