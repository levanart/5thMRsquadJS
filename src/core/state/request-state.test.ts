import { afterEach, describe, expect, it, vi } from 'vitest';
import { UPDATERS_REJECT_TIMEOUT } from '../../constants';
import { createFakeState } from '../../test/fakes';
import { requestState } from './request-state';

describe('requestState', () => {
  afterEach(() => vi.useRealTimers());

  it('subscribes before issuing RCON and coalesces concurrent requests', async () => {
    const { state } = createFakeState();
    state.execute = vi.fn(async (event) => {
      state.coreListener.emit(event, 42);
      return '';
    });
    const apply = vi.fn();
    const first = requestState(state, 'test', apply);
    const second = requestState(state, 'test', apply);
    expect(first).toBe(second);
    expect(await first).toBe(true);
    expect(state.execute).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledWith(42);
    expect(state.coreListener.listenerCount('test')).toBe(0);
  });

  it('removes listener and does not apply late replies after a timeout', async () => {
    vi.useFakeTimers();
    const { state } = createFakeState();
    const apply = vi.fn();
    const pending = requestState(state, 'test', apply);
    await vi.advanceTimersByTimeAsync(UPDATERS_REJECT_TIMEOUT);
    expect(await pending).toBe(false);
    expect(state.coreListener.listenerCount('test')).toBe(0);
    state.coreListener.emit('test', 5);
    expect(apply).not.toHaveBeenCalled();
    const retry = requestState(state, 'test', apply);
    state.coreListener.emit('test', 7);
    expect(await retry).toBe(true);
    expect(apply).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledWith(7);
  });

  it('handles a rejected RCON command without leaking a listener', async () => {
    const { state } = createFakeState();
    state.execute = vi.fn().mockRejectedValue(new Error('offline'));
    const apply = vi.fn();
    expect(await requestState(state, 'test', apply)).toBe(false);
    expect(state.coreListener.listenerCount('test')).toBe(0);
    expect(apply).not.toHaveBeenCalled();
  });
});
