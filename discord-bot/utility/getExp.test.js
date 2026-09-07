import { describe, expect, it } from 'vitest';
import getExp from './getExp.js';

const userWithTime = (timeplayed) => ({
  kills: 0,
  death: 0,
  revives: 0,
  teamkills: 0,
  squad: { cmd: 0, leader: 0, timeplayed },
  matches: { won: 0, lose: 0 },
});

describe('getExp', () => {
  it.each([
    [0, 'Private'],
    [5000, 'Private_first_class'],
    [10000, 'Junior_sergeant'],
    [20000, 'Sergeant'],
    [30000, 'Senior_sergeant'],
    [40000, 'Master_sergeant'],
    [60000, 'Warrant_officer'],
    [80000, 'Senior_warrant_officer'],
    [100000, 'Junior_lieutenant'],
    [120000, 'Lieutenant'],
    [140000, 'Senior_lieutenant'],
    [160000, 'Captain'],
    [180000, 'Major'],
    [240000, 'Lieutenant_colonel'],
    [280000, 'Colonel'],
    [340000, 'Major_general'],
    [380000, 'Lieutenant_general'],
    [440000, 'Colonel_general'],
    [500000, 'General'],
    [600000, 'Marshal'],
  ])('assigns the correct rank at the exact %i EXP boundary', (exp, rank) => {
    expect(getExp(userWithTime(exp)).rankImg).toBe(rank);
  });

  it('keeps values immediately below a boundary in the previous rank', () => {
    expect(getExp(userWithTime(4999)).rankImg).toBe('Private');
    expect(getExp(userWithTime(599999)).rankImg).toBe('General');
  });

  it('clamps negative EXP to zero and always returns the first rank', () => {
    expect(
      getExp({
        ...userWithTime(0),
        death: 100,
        teamkills: 100,
        matches: { won: 0, lose: 100 },
      }),
    ).toEqual({
      rankPct: 0,
      rankStr: 'Рядовой',
      expProgress: '0 / 5000',
      img: 'firstRank',
      rankImg: 'Private',
    });
  });

  it('normalizes missing, string and non-finite counters', () => {
    expect(getExp().rankImg).toBe('Private');
    expect(getExp(userWithTime('5000')).rankImg).toBe('Private_first_class');
    expect(
      getExp({
        kills: Number.NaN,
        squad: { timeplayed: Number.POSITIVE_INFINITY },
        matches: {},
      }).rankImg,
    ).toBe('Private');
  });

  it('preserves the existing EXP coefficients', () => {
    const result = getExp({
      kills: 1,
      death: 1,
      revives: 1,
      teamkills: 1,
      squad: { cmd: 1, leader: 1, timeplayed: 1 },
      matches: { won: 1, lose: 1 },
    });

    expect(result.expProgress).toBe('16 / 5000');
  });
});
