/**
 * Fake network latency and failures for the prototype (SDD §10.5 "Simulate network error").
 * Screens wrap store actions in mockRequest() so loading and error states are real.
 */
import { useDb } from './store';

export class NetworkError extends Error {
  constructor() {
    super('Connection problem. Check your network and try again.');
    this.name = 'NetworkError';
  }
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockRequest<T>(
  run: () => T,
  options: { minMs?: number; maxMs?: number } = {},
): Promise<T> {
  const { minMs = 300, maxMs = 600 } = options;
  await delay(minMs + Math.random() * (maxMs - minMs));
  const { demo, setFailNextRequest } = useDb.getState();
  if (demo.failNextRequest) {
    setFailNextRequest(false);
    throw new NetworkError();
  }
  return run();
}
