import { NETWORK_TIMEOUT_MS } from '../config';

/**
 * Shared helper (changes go through Anshika).
 * Runs a network call and resolves with `fallback` if it fails OR takes longer than the timeout.
 * Never throws. Use for every call to our server or Base44.
 *
 *   const offers = await withFallback(() => fetchOffers(), mockOffers);
 */
export async function withFallback<T>(
  call: (signal: AbortSignal) => Promise<T>,
  fallback: T | (() => T),
  timeoutMs: number = NETWORK_TIMEOUT_MS,
): Promise<T> {
  const getFallback = () => (typeof fallback === 'function' ? (fallback as () => T)() : fallback);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(getFallback());
    }, timeoutMs);
  });
  try {
    return await Promise.race([call(controller.signal), timeout]);
  } catch (err) {
    if (__DEV__) console.warn('[withFallback] using mock data:', err);
    return getFallback();
  } finally {
    clearTimeout(timer);
  }
}
