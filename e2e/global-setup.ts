import { startE2eStack } from './support/stack.js';

/** Boot the isolated E2E stack once per Playwright run and return its teardown hook. */
export default async function globalSetup(): Promise<() => Promise<void>> {
  const startFrontend = process.env.E2E_START_FRONTEND !== '0';
  const stack = await startE2eStack({ startFrontend });
  return async () => {
    await stack.stop();
  };
}
