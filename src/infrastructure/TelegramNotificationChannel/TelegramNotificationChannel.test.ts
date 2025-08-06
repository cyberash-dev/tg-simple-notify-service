import type { Notification } from "@domain/Notification/entities/Notification";
import { FakeTelegramMessages } from "./TelegramMessages";
import { TelegramNotificationChannel } from "./TelegramNotificationChannel";

describe("TelegramNotificationChannel", () => {
	let telegramNotificationChannel: TelegramNotificationChannel;
	let fakeTelegramMessages: FakeTelegramMessages;

	beforeEach(() => {
		fakeTelegramMessages = new FakeTelegramMessages();
		telegramNotificationChannel = new TelegramNotificationChannel(fakeTelegramMessages);
	});

	describe("notify", () => {
		it("should send message to one recipient", async () => {
			const notification: Notification<string> = {
				message: "Test message",
				targets: ["chat123"],
			};

			await telegramNotificationChannel.notify(notification);

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages).toHaveLength(1);
			expect(sentMessages[0]).toEqual({
				chatId: "chat123",
				message: "Test message",
			});
		});

		it("should send message to multiple recipients", async () => {
			const notification: Notification<string> = {
				message: "Broadcast message",
				targets: ["chat123", "chat456", "chat789"],
			};

			await telegramNotificationChannel.notify(notification);

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages).toHaveLength(3);
			expect(sentMessages).toEqual([
				{ chatId: "chat123", message: "Broadcast message" },
				{ chatId: "chat456", message: "Broadcast message" },
				{ chatId: "chat789", message: "Broadcast message" },
			]);
		});

		it("should not send messages when recipient list is empty", async () => {
			const notification: Notification<string> = {
				message: "Empty targets message",
				targets: [],
			};

			await telegramNotificationChannel.notify(notification);

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages).toHaveLength(0);
		});

		it("should handle errors when sending messages", async () => {
			const notification: Notification<string> = {
				message: "Error message",
				targets: ["chat123"],
			};

			fakeTelegramMessages.simulateError("API Error");

			await expect(telegramNotificationChannel.notify(notification)).rejects.toThrow("API Error");
		});

		it("should send messages in parallel to all recipients", async () => {
			const notification: Notification<string> = {
				message: "Parallel test",
				targets: ["chat1", "chat2", "chat3", "chat4", "chat5"],
			};

			const startTime = Date.now();
			await telegramNotificationChannel.notify(notification);
			const endTime = Date.now();

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages).toHaveLength(5);
			expect(endTime - startTime).toBeLessThan(100);
		});

		it("should handle special characters in messages", async () => {
			const notification: Notification<string> = {
				message: "Special chars: @#$%^&*()_+-={}[]|\\:\";'<>?,./",
				targets: ["chat123"],
			};

			await telegramNotificationChannel.notify(notification);

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages[0].message).toBe("Special chars: @#$%^&*()_+-={}[]|\\:\";'<>?,./");
		});

		it("should handle empty strings in chatId", async () => {
			const notification: Notification<string> = {
				message: "Test message",
				targets: ["", "chat123", ""],
			};

			await telegramNotificationChannel.notify(notification);

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages).toHaveLength(3);
			expect(sentMessages[0].chatId).toBe("");
			expect(sentMessages[1].chatId).toBe("chat123");
			expect(sentMessages[2].chatId).toBe("");
		});

		it("should handle very long messages", async () => {
			const longMessage = "A".repeat(10000);
			const notification: Notification<string> = {
				message: longMessage,
				targets: ["chat123"],
			};

			await telegramNotificationChannel.notify(notification);

			const sentMessages = fakeTelegramMessages.getSentMessages();
			expect(sentMessages[0].message).toBe(longMessage);
			expect(sentMessages[0].message.length).toBe(10000);
		});
	});
});
