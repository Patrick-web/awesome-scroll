// Lets Node run src/lib/*.ts directly: resolves extensionless relative
// imports (`./parse`) to `.ts` files, as Metro and TypeScript do.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.{1,2}\//.test(specifier) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      try {
        return next(`${specifier}.ts`, context);
      } catch {
        // Fall through to default resolution.
      }
    }
    return next(specifier, context);
  },
});
