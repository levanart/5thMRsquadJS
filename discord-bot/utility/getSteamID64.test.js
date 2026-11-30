import { describe, expect, it } from 'vitest';
import getSteamID64 from './getSteamID64.js';

describe('Steam ID input', () => {
  it('accepts SteamID64 and a profile URL without using Steam API', async () => {
    expect(await getSteamID64('', ' 76561190000000000 ')).toBe(
      '76561190000000000',
    );
    expect(
      await getSteamID64(
        '',
        'https://steamcommunity.com/profiles/76561190000000000/',
      ),
    ).toBe('76561190000000000');
  });
  it('rejects unrelated or malformed URLs and missing vanity API key', async () => {
    expect(
      await getSteamID64('', 'https://example.com/76561190000000000'),
    ).toBe(false);
    expect(await getSteamID64('', 'https://steamcommunity.com/id/test')).toBe(
      false,
    );
    expect(await getSteamID64('', null)).toBe(false);
  });
});
