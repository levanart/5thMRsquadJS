import { EventEmitter } from 'node:events';
import { parseLine } from 'squad-logs';
import { describe, expect, it } from 'vitest';
import { EVENTS } from '../../constants';

describe('Squad v10.6 log parser', () => {
  it('emits world events and handles compact combat log formatting', () => {
    const emitter = new EventEmitter();
    const capture: unknown[] = [];
    const damage: unknown[] = [];
    emitter.on(EVENTS.CAPTURE_ZONE_CAPTURED, (data) => capture.push(data));
    emitter.on(EVENTS.PLAYER_DAMAGED, (data) => damage.push(data));
    const prefix = '[2026.10.01-20.01.39:558][937]LogSquad: ';
    parseLine(
      prefix + 'Capture zone Example was fully captured by team 1',
      emitter,
    );
    parseLine(
      prefix +
        `Player:Test ActualDamage=7.000000 from Other (Online IDs: EOS: ${'a'.repeat(32)} steam: 76561198000000000 | Player Controller ID: BP_Controller_C)caused by BP_Rifle_C_12`,
      emitter,
    );
    expect(capture).toEqual([
      expect.objectContaining({ flagName: 'Example', teamID: 1 }),
    ]);
    expect(damage).toEqual([
      expect.objectContaining({ victimName: 'Test', damage: 7 }),
    ]);
  });
});
