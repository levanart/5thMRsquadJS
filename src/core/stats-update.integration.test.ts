import { MongoClient } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { minuteInsertDefaults } from '../rnsdb';
import { counterUpdate, gameUpdate } from './stats-update';

// Only an explicitly provisioned, disposable local CI instance is allowed.
const uri = process.env.TEST_MONGO_URI;
const localUri = 'mongodb://127.0.0.1:27017';

describe.skipIf(uri !== localUri)('MongoDB integration', () => {
  it('upserts a missing player and keeps derived counters accurate during concurrent writes', async () => {
    const client = new MongoClient(localUri, {
      serverSelectionTimeoutMS: 3000,
    });
    const db = client.db(`squadjs_test_${randomUUID().replace(/-/g, '')}`);
    const stats = db.collection<{
      _id: string;
      kills?: number;
      death?: number;
      kd?: number;
      matches?: { matches: number; winrate: number };
      squad?: { timeplayed: number };
      name?: string;
    }>('stats');
    try {
      await client.connect();
      await stats.updateOne(
        { _id: 'test' },
        minuteInsertDefaults(
          { steamID: 'test', name: 'Test' },
          {
            'squad.timeplayed': 1,
            'roles._scout': 1,
            'possess.BP_X': 1,
            exp: 1,
          },
        ),
        { upsert: true },
      );
      await Promise.all([
        ...Array.from({ length: 10 }, () =>
          stats.updateOne({ _id: 'test' }, counterUpdate({ kills: 1 })),
        ),
        ...Array.from({ length: 5 }, () =>
          stats.updateOne({ _id: 'test' }, counterUpdate({ death: 1 })),
        ),
        ...Array.from({ length: 3 }, () =>
          stats.updateOne(
            { _id: 'test' },
            gameUpdate({ 'matches.won': 1 }, 'won'),
          ),
        ),
        stats.updateOne(
          { _id: 'test' },
          gameUpdate({ 'matches.lose': 1 }, 'lose'),
        ),
      ]);
      expect(await stats.findOne({ _id: 'test' })).toMatchObject({
        name: 'Test',
        kills: 10,
        death: 5,
        kd: 2,
        matches: { matches: 4, winrate: 75 },
        squad: { timeplayed: 1 },
      });
    } finally {
      await db.dropDatabase().catch(() => undefined);
      await client.close();
    }
  }, 15000);
});
