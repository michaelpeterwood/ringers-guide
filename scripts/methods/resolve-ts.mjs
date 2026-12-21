// Lets Node run the app's TypeScript modules directly (Node 22.18+ strips the
// types). The app imports modules without an extension, as Vite allows; this
// hook adds ".ts" for relative imports that need it.
import { register } from 'node:module';

register(
  'data:text/javascript,' +
    encodeURIComponent(`
      import { existsSync } from 'node:fs';
      import { fileURLToPath } from 'node:url';
      export async function resolve(spec, ctx, next) {
        if (spec.startsWith('.') && !/\\.[cm]?[jt]sx?$|\\.json$/.test(spec) && ctx.parentURL?.startsWith('file:')) {
          const url = new URL(spec + '.ts', ctx.parentURL);
          if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
        }
        return next(spec, ctx);
      }
    `),
);
