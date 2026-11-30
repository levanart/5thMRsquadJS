import { UPDATERS_REJECT_TIMEOUT } from '../../constants';
import { TState } from '../../types';

const inFlight = new WeakMap<
  TState['coreListener'],
  Map<string, Promise<boolean>>
>();

/** One pending RCON request per server/event, with bounded listener lifetime. */
export function requestState<T>(
  state: TState,
  event: string,
  apply: (data: T) => void,
): Promise<boolean> {
  const { coreListener, execute, logger } = state;
  let pending = inFlight.get(coreListener);
  if (!pending) {
    pending = new Map();
    inFlight.set(coreListener, pending);
  }
  const existing = pending.get(event);
  if (existing) return existing;
  const requests = pending;
  const request = new Promise<boolean>((resolve) => {
    let done = false;
    const finish = (ok: boolean, error?: unknown) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      coreListener.off(event, onData);
      requests.delete(event);
      if (!ok) logger.warn(`State update ${event} failed: ${String(error)}`);
      resolve(ok);
    };
    const onData = (data: T) => {
      try {
        apply(data);
        finish(true);
      } catch (error) {
        finish(false, error);
      }
    };
    const timeout = setTimeout(
      () => finish(false, 'RCON timeout'),
      UPDATERS_REJECT_TIMEOUT,
    );
    coreListener.once(event, onData);
    // Start after the request has been registered, including for synchronous emitters.
    void Promise.resolve()
      .then(() => execute(event))
      .catch((error) => finish(false, error));
  });
  requests.set(event, request);
  return request;
}
