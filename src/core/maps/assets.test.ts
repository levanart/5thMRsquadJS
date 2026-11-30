import { describe, expect, it } from 'vitest';
import { createFakeState } from '../../test/fakes';
import { classifyVehicle } from '../elo';
import { squadAssets } from './assets';
import { initMaps, validateMaps } from './index';

describe('Squad game catalog', () => {
  it('loads the complete 10.6 vanilla map and team catalog', async () => {
    const { state } = createFakeState();
    const maps = await initMaps('vanilla.json', state.logger);
    expect(Object.keys(maps)).toHaveLength(240);
    for (const name of [
      'AlBasrah_RAAS_v3',
      'Harju_Invasion_v4_CL',
      'Gorodok_Invasion_v4_CL',
      'Yehorivka_AAS_v1_WP',
    ])
      expect(maps[name]).toBeDefined();
    expect(maps.Harju_Invasion_v4_CL.Team1).toBeDefined();
    expect(maps.Harju_Invasion_v4_CL.Team2).toBeDefined();
  });
  it('keeps mod maps and rejects malformed team shapes', async () => {
    const { state } = createFakeState();
    expect(Object.keys(await initMaps('heli.json', state.logger))).toHaveLength(
      11,
    );
    expect(() => validateMaps({ Bad: null })).toThrow();
    expect(() =>
      validateMaps({
        Bad: { Team1: { BLUFOR: { USA: 'CombinedArms' } }, Team2: {} },
      }),
    ).toThrow();
    await expect(initMaps('missing.json', state.logger)).rejects.toThrow();
  });
  it('classifies new and old vehicle log identifiers', () => {
    expect(squadAssets.version).toBe('10.6');
    expect(Object.keys(squadAssets.vehicles).length).toBeGreaterThan(450);
    expect(classifyVehicle('BP_CH178_C_123')).toBe('heli');
    expect(classifyVehicle('BP_ACV-15_C')).toBe('armor');
    expect(classifyVehicle('BP_AAVP7A1_Woodland_Logi_C')).toBe('logi');
    expect(classifyVehicle('BP_T90A_Turret')).toBe('armor');
  });
});
