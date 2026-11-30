import { describe, expect, it } from 'vitest';
import calcVehicleKills from './calcVehicleKills.js';
import calcVehicleTime from './calcVehicleTime.js';
import { leaderboardPlayer } from './sortUsers.js';
import { formatMinutes, statsView, summarizeWeapons } from './statsView.js';

describe('stat cards and leaderboard data', () => {
  it('supports first-time players with no roles or weapons', () => {
    const view = statsView({ name: ' Rookie ' });
    expect(view.name).toBe('Rookie');
    expect(view.kills).toBe(0);
    expect(view.matches.matches).toBe(0);
    expect(view.role).toBeUndefined();
    expect(view.favourite).toBeUndefined();
  });
  it('groups game assets and accepts legacy records', () => {
    const summary = summarizeWeapons({
      BP_M4A1_C: 1,
      BP_M4A1_Pro: '5',
      BP_Projectile_155mm_C: 10,
      BP_SKS_Bayonet_C: 2,
      BP_SOCP_Knife_ADF_C: 3,
      AK74M: 1,
    });
    expect(summary).toEqual({
      favourite: { name: 'M4A1', count: 6 },
      artillery: 10,
      knives: 5,
    });
    expect(
      summarizeWeapons({ BP_Projectile_155mm_C: 4 }).favourite,
    ).toBeUndefined();
  });
  it('preserves sub-hour and multi-day time', () => {
    expect(formatMinutes(0)).toBe('0м');
    expect(formatMinutes(17)).toBe('17м');
    expect(formatMinutes(1505)).toBe('1д 1ч 5м');
  });
  it('uses SDK vehicle identifiers and historical fallbacks', async () => {
    expect(
      await calcVehicleTime({
        BP_CH178_C: 10,
        'BP_ACV-15_C': 6,
        BP_FV510: 5,
        BP_UH60_OLD: 20,
        BP_AAVP7A1_Logi_C: 100,
      }),
    ).toEqual([11, 30]);
    expect(
      await calcVehicleKills({
        BP_BTR80_30mm_C: 4,
        BP_LAV25_C: 3,
        BP_M4A1_C: 10,
      }),
    ).toBe(7);
    expect(await calcVehicleKills(null)).toBe(0);
    expect(
      await calcVehicleKills({ BP_BMP3M_Turret_C: 7, 'BP_ACV-15_MG3_C': 2 }),
    ).toBe(9);
  });
  it('keeps player names with spaces and digits separate from stats', () => {
    expect(
      leaderboardPlayer({
        name: ' Group 123 ',
        kills: '5',
        matches: {},
        squad: null,
      }),
    ).toEqual({
      name: 'Group 123',
      kills: 5,
      death: 0,
      revives: 0,
      teamkills: 0,
      kd: 0,
      matches: 0,
      'squad.seed': 0,
    });
  });
});
