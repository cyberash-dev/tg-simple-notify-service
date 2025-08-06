import type { HttpReply, HttpServer, RouteHandler, RouteOptions } from "@adapters/HttpServer";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyServerOptions } from "fastify";

export class FastifyHttpServer implements HttpServer {
	private readonly app: FastifyInstance;

	constructor(options: FastifyServerOptions = { logger: true }) {
		this.app = Fastify(options);
	}

	get(path: string, handler: RouteHandler, options?: RouteOptions): void {
		const createHttpReply = (reply: FastifyReply): HttpReply => ({
			code: (statusCode: number) => {
				reply.code(statusCode);
				return createHttpReply(reply);
			},
			send: (payload: unknown) => reply.send(payload),
		});

		if (options) {
			this.app.get(
				path,
				{
					preHandler: options.preHandler
						? async (request, reply) => {
								if (options.preHandler) {
									await options.preHandler(
										{
											headers: request.headers as Record<string, string | string[] | undefined>,
											body: request.body,
										},
										createHttpReply(reply),
									);
								}
							}
						: undefined,
					schema: options.schema,
				},
				async (request, reply) => {
					await handler(
						{
							headers: request.headers as Record<string, string | string[] | undefined>,
							body: request.body,
						},
						createHttpReply(reply),
					);
				},
			);
		} else {
			this.app.get(path, async (request, reply) => {
				await handler(
					{
						headers: request.headers as Record<string, string | string[] | undefined>,
						body: request.body,
					},
					createHttpReply(reply),
				);
			});
		}
	}

	post<T = unknown>(path: string, handler: RouteHandler<T>, options?: RouteOptions): void {
		const createHttpReply = (reply: FastifyReply): HttpReply => ({
			code: (statusCode: number) => {
				reply.code(statusCode);
				return createHttpReply(reply);
			},
			send: (payload: unknown) => reply.send(payload),
		});

		if (options) {
			this.app.post(
				path,
				{
					preHandler: options.preHandler
						? async (request, reply) => {
								if (options.preHandler) {
									await options.preHandler(
										{
											headers: request.headers as Record<string, string | string[] | undefined>,
											body: request.body,
										},
										createHttpReply(reply),
									);
								}
							}
						: undefined,
					schema: options.schema,
				},
				async (request, reply) => {
					await handler(
						{
							headers: request.headers as Record<string, string | string[] | undefined>,
							body: request.body,
						} as Parameters<RouteHandler<T>>[0],
						createHttpReply(reply),
					);
				},
			);
		} else {
			this.app.post(path, async (request, reply) => {
				await handler(
					{
						headers: request.headers as Record<string, string | string[] | undefined>,
						body: request.body,
					} as Parameters<RouteHandler<T>>[0],
					createHttpReply(reply),
				);
			});
		}
	}

	async listen(options: { port: number; host: string }): Promise<void> {
		await this.app.listen({ port: options.port, host: options.host });
	}

	async close(): Promise<void> {
		await this.app.close();
	}
}
