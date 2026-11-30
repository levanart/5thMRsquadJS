import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EVENTS } from '../constants';
import { creatingTimeStamp, pushMatchHistory, updateGames } from '../rnsdb';
import { createFakeState, makePlayer } from '../test/fakes';
import rnsStats from './rns-stats';

vi.mock('../rnsdb', () => ({
  applyMatchElo: vi.fn(),
  creatingTimeStamp: vi.fn(),
  bulkUpdatePlayerMinute: vi.fn(),
  pushMatchHistory: vi.fn(),
  updateGames: vi.fn(),
  updateUser: vi.fn(),
}));

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe('rnsStats round lifecycle', () => {
  let dispose: Array<() => void>;
  beforeEach(() => {
    vi.useFakeTimers();
    dispose = [];
  });
  afterEach(() => {
    dispose.forEach((fn) => fn());
    vi.useRealTimers();
  });

  const setup = () => {
    const fake = createFakeState({
      currentMap: { layer: 'Gorodok_RAAS_v1', level: 'Gorodok' },
      players: [makePlayer({ steamID: 'p1', teamID: '1', name: 'One' })],
    });
    rnsStats.setup({
      state: fake.state,
      logger: fake.state.logger,
      options: {
        eloEnabled: false,
        eloMinPlayers: 10,
        eloDisplayMode: 'conservative',
      },
      registerDisposable: (fn) =>
        dispose.push(typeof fn === 'function' ? fn : () => fn.dispose()),
    });
    return fake;
  };

  it('never counts the same round twice', async () => {
    const { listener } = setup();
    listener.emit(EVENTS.ROUND_TICKETS, { team: '1', action: 'won' });
    listener.emit(EVENTS.ROUND_ENDED);
    listener.emit(EVENTS.ROUND_ENDED);
    await flush();
    expect(updateGames).toHaveBeenCalledOnce();
    expect(pushMatchHistory).toHaveBeenCalledOnce();
    expect(creatingTimeStamp).toHaveBeenCalledOnce();
  });

  it('does not overwrite the next round when prior database writes finish late', async () => {
    const { state, listener } = setup();
    let resolve!: () => void;
    vi.mocked(updateGames).mockImplementationOnce(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    listener.emit(EVENTS.ROUND_TICKETS, { team: '1', action: 'won' });
    listener.emit(EVENTS.ROUND_ENDED);
    listener.emit(EVENTS.NEW_GAME);
    state.players = [makePlayer({ steamID: 'p2', teamID: '2', name: 'Two' })];
    state.currentMap = { layer: 'Narva_AAS_v1', level: 'Narva' };
    listener.emit(EVENTS.ROUND_TICKETS, { team: '2', action: 'won' });
    resolve();
    await flush();
    listener.emit(EVENTS.ROUND_ENDED);
    await flush();
    expect(pushMatchHistory).toHaveBeenCalledTimes(2);
    expect(pushMatchHistory).toHaveBeenNthCalledWith(
      1,
      state.id,
      'p1',
      expect.objectContaining({ layer: 'Gorodok_RAAS_v1', result: 'won' }),
    );
    expect(pushMatchHistory).toHaveBeenNthCalledWith(
      2,
      state.id,
      'p2',
      expect.objectContaining({ layer: 'Narva_AAS_v1', result: 'won' }),
    );
  });
});
