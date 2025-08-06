export type HttpRequest = {
	headers: Record<string, string | string[] | undefined>;
	body: unknown;
};

export type HttpReply = {
	code(statusCode: number): HttpReply;
	send(payload: unknown): void;
};

export type PreHandler = (request: HttpRequest, reply: HttpReply) => Promise<void>;

export type RouteSchema = {
	body?: {
		type: string;
		required?: string[];
		properties?: Record<string, { type: string }>;
	};
};

export type RouteOptions = {
	preHandler?: PreHandler;
	schema?: RouteSchema;
};

export type RouteHandler<T = unknown> = (request: HttpRequest & { body: T }, reply: HttpReply) => Promise<void>;

export type HttpServer = {
	get(path: string, handler: RouteHandler): void;
	get(path: string, handler: RouteHandler, options: RouteOptions): void;
	post<T = unknown>(path: string, handler: RouteHandler<T>): void;
	post<T = unknown>(path: string, handler: RouteHandler<T>, options: RouteOptions): void;
	listen(options: { port: number; host: string }): Promise<void>;
	close(): Promise<void>;
};

type RouteConfig = {
	method: "GET" | "POST";
	path: string;
	handler: RouteHandler;
	options?: RouteOptions;
};

type RequestResponse = {
	statusCode: number;
	payload: unknown;
};

export class FakeHttpServer implements HttpServer {
	private routes: RouteConfig[] = [];
	private responses: RequestResponse[] = [];
	private isListening = false;
	private serverOptions: { port: number; host: string } | null = null;

	get(path: string, handler: RouteHandler, options?: RouteOptions): void {
		this.routes.push({
			method: "GET",
			path,
			handler,
			options,
		});
	}

	post<T = unknown>(path: string, handler: RouteHandler<T>, options?: RouteOptions): void {
		this.routes.push({
			method: "POST",
			path,
			handler: handler as RouteHandler,
			options,
		});
	}

	async listen(options: { port: number; host: string }): Promise<void> {
		this.isListening = true;
		this.serverOptions = options;
	}

	async close(): Promise<void> {
		this.isListening = false;
		this.serverOptions = null;
	}

	async simulateRequest(
		method: "GET" | "POST",
		path: string,
		headers: Record<string, string | string[] | undefined> = {},
		body: unknown = null,
	): Promise<RequestResponse[]> {
		this.responses = [];

		const route = this.routes.find((r) => r.method === method && r.path === path);
		if (!route) {
			throw new Error(`Route ${method} ${path} not found`);
		}

		const request: HttpRequest & { body: unknown } = {
			headers,
			body,
		};

		let currentStatusCode = 200;
		let responseSent = false;

		const reply: HttpReply = {
			code: (statusCode: number) => {
				currentStatusCode = statusCode;
				return reply;
			},
			send: (payload: unknown) => {
				if (!responseSent) {
					this.responses.push({ statusCode: currentStatusCode, payload });
					responseSent = true;
				}
			},
		};

		if (route.options?.preHandler) {
			await route.options.preHandler(request, reply);
			if (this.responses.length > 0) {
				return this.responses;
			}
		}

		await route.handler(request, reply);
		return this.responses;
	}

	getRoutes(): RouteConfig[] {
		return [...this.routes];
	}

	isServerListening(): boolean {
		return this.isListening;
	}

	getServerOptions(): { port: number; host: string } | null {
		return this.serverOptions;
	}

	reset(): void {
		this.routes = [];
		this.responses = [];
		this.isListening = false;
		this.serverOptions = null;
	}
}
