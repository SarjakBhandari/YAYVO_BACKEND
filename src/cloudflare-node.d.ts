declare module "cloudflare:node" {
  export function httpServerHandler(options: {
    port: number;
  }): {
    fetch(
      request: Request,
      env: object,
      context: object,
    ): Promise<Response>;
  };
}

declare module "cloudflare:workers" {
  export class DurableObject<Env> {
    protected readonly ctx: DurableObjectState;
    protected readonly env: Env;
    constructor(ctx: DurableObjectState, env: Env);
  }

  export interface DurableObjectState {}
}
