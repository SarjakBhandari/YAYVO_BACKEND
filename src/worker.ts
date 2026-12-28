import { createServer } from "node:http";
import { DurableObject, DurableObjectState } from "cloudflare:workers";
import { httpServerHandler } from "cloudflare:node";
import app from "./app";

interface DurableObjectNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
}

interface WorkerEnv extends Record<string, unknown> {
  MONGODB_API: DurableObjectNamespace;
}

export class MongoApi extends DurableObject<WorkerEnv> {
  private readonly serverHandler;

  constructor(ctx: DurableObjectState, env: WorkerEnv) {
    super(ctx, env);
    const server = createServer(app);
    server.listen(8787);
    this.serverHandler = httpServerHandler({ port: 8787 });
  }

  fetch(request: Request) {
    return this.serverHandler.fetch(request, this.env, this.ctx);
  }
}

export default {
  fetch(request: Request, env: WorkerEnv) {
    const id = env.MONGODB_API.idFromName("yayvo-api");
    return env.MONGODB_API.get(id).fetch(request);
  },
};
