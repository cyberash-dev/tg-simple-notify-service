import type { RandomString } from "@infrastructure/TokenRepository";
import { randomUUID } from "crypto";

export class RandomUUID implements RandomString {
	next(): string {
		return randomUUID();
	}
}
