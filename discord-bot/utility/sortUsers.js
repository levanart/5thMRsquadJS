import { getCollection } from './database.js';
import { numberValue } from './gameData.js';

const sortFields = new Set([
  'kills',
  'death',
  'revives',
  'teamkills',
  'kd',
  'matches.matches',
  'squad.seed',
]);

export function leaderboardPlayer(player) {
  return {
    name: String(player.name ?? '').trim() || 'Игрок',
    kills: numberValue(player.kills),
    death: numberValue(player.death),
    revives: numberValue(player.revives),
    teamkills: numberValue(player.teamkills),
    kd: numberValue(player.kd),
    matches: numberValue(player.matches?.matches),
    'squad.seed': numberValue(player.squad?.seed),
  };
}

async function sortUsers(db, sort, status) {
  const field = sort === 'matches' ? 'matches.matches' : sort;
  if (!sortFields.has(field))
    throw new Error(`Unsupported leaderboard field: ${sort}`);
  const temporary = status === 'temp';
  const count = sort === 'squad.seed' ? 1 : temporary ? 5 : 50;
  const collection = await getCollection(
    db,
    temporary ? 'tempstats' : 'mainstats',
  );
  const result = await collection
    .find(
      { 'matches.matches': { $gte: count } },
      {
        projection: {
          name: 1,
          kills: 1,
          death: 1,
          revives: 1,
          teamkills: 1,
          kd: 1,
          'matches.matches': 1,
          'squad.seed': 1,
        },
      },
    )
    .sort({ [field]: -1, _id: 1 })
    .limit(20)
    .toArray();
  return result.map(leaderboardPlayer);
}

export default sortUsers;
