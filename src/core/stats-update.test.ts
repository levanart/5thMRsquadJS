import { describe, expect, it } from 'vitest';
import { counterUpdate, gameUpdate } from './stats-update';

describe('atomic Mongo statistics updates', () => {
  it('increments game counters and computes K/D from the same updated document', () => {
    const [inc, derived] = counterUpdate({
      kills: 1,
      'weapons.BP_M4A1': 1,
      exp: 2,
    });
    expect(inc.$set.kills).toEqual({ $add: [{ $ifNull: ['$kills', 0] }, 1] });
    expect(inc.$set['weapons.BP_M4A1']).toBeDefined();
    expect(derived.$set.kd.$cond).toEqual([
      { $gt: [{ $ifNull: ['$death', 0] }, 0] },
      {
        $round: [
          { $divide: [{ $ifNull: ['$kills', 0] }, { $ifNull: ['$death', 0] }] },
          2,
        ],
      },
      { $ifNull: ['$kills', 0] },
    ]);
  });
  it('keeps commander and normal match counts independent', () => {
    const [, normal] = gameUpdate({ 'matches.won': 1 }, 'won');
    const [, commander] = gameUpdate({ 'matches.cmdlose': 1 }, 'cmdlose');
    expect(Object.keys(normal.$set)).toEqual([
      'matches.matches',
      'matches.winrate',
    ]);
    expect(Object.keys(commander.$set)).toEqual([
      'matches.cmdmatches',
      'matches.cmdwinrate',
    ]);
    expect(commander.$set['matches.cmdmatches']).toEqual({
      $add: [
        { $ifNull: ['$matches.cmdwon', 0] },
        { $ifNull: ['$matches.cmdlose', 0] },
      ],
    });
  });
});
