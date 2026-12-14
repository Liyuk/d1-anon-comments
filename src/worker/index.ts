import { processReplyNoticesQueue } from './mail.ts';
import { handleWorkerRequest } from './routes.ts';
import type { ExecutionContextLike, WorkerEnv, WorkerRuntimeOverrides } from './types.ts';

export * from './types.ts';
export * from './crypto.ts';
export * from './rate-limit.ts';
export * from './anti-spam.ts';
export * from './mail.ts';
export { handleWorkerRequest } from './routes.ts';

export function createWorkerHandler(overrides: WorkerRuntimeOverrides = {}) {
  return {
    async fetch(
      request: Request,
      env: WorkerEnv,
      ctx?: ExecutionContextLike,
    ): Promise<Response> {
      return handleWorkerRequest(request, env, ctx, overrides);
    },
    async scheduled(
      _controller: { scheduledTime?: number; cron?: string },
      env: WorkerEnv,
      ctx?: ExecutionContextLike,
    ): Promise<void> {
      const work = processReplyNoticesQueue(env.DB, env, overrides);
      if (ctx) {
        ctx.waitUntil(work);
      } else {
        await work;
      }
    },
  };
}

const defaultWorker = createWorkerHandler();
export default defaultWorker;
