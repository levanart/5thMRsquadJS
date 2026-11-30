import { describe, expect, it, vi } from 'vitest';
import './fonts.js';
import leaderboard from './leaderboard.js';
import sortUsers from './sortUsers.js';

vi.mock('./sortUsers.js', () => ({ default: vi.fn() }));

const options = () => {
  const edit = vi.fn().mockResolvedValue(undefined);
  const channel = { messages: { fetch: vi.fn().mockResolvedValue({ edit }) } };
  return {
    edit,
    config: {
      channel,
      db: 'test',
      sort: 'kills',
      messageId: 'test',
      authorName: 'Топ 20',
      seconds: 0,
      status: 'main',
    },
  };
};

describe('leaderboard updates', () => {
  it('awaits the real edit and renders even with an empty player list', async () => {
    sortUsers.mockResolvedValueOnce([]);
    const { edit, config } = options();
    await leaderboard(config);
    expect(edit).toHaveBeenCalledOnce();
    expect(edit.mock.calls[0][0].attachments).toEqual([]);
  });
  it('propagates failures to the caller instead of creating an unhandled timer rejection', async () => {
    sortUsers.mockRejectedValueOnce(new Error('database unavailable'));
    const { edit, config } = options();
    await expect(leaderboard(config)).rejects.toThrow('database unavailable');
    expect(edit).not.toHaveBeenCalled();
  });
});
