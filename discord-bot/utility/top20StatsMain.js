import options from '../config.js';
import leaderboard from './leaderboard.js';

const {
  top20KillsMessageID,
  top20DeathMessageID,
  top20RevivesMessageID,
  top20TKMessageID,
  top20KDMessageID,
  top20SeedMessageID,
} = options;

async function top20StatsMain(leaderboardChannelId, db) {
  const statsConfig = [
    {
      sort: 'kills',
      messageId: top20KillsMessageID,
      authorName: 'Топ 20\nпо убийствам',
      seconds: 1000,
      status: 'main',
    },
    {
      sort: 'death',
      messageId: top20DeathMessageID,
      authorName: 'Топ 20\nпо смертям',
      seconds: 5000,
      status: 'main',
    },
    {
      sort: 'revives',
      messageId: top20RevivesMessageID,
      authorName: 'Топ 20\nмедиков',
      seconds: 10000,
      status: 'main',
    },
    {
      sort: 'teamkills',
      messageId: top20TKMessageID,
      authorName: 'Топ 20\nтимкилеров',
      seconds: 15000,
      status: 'main',
    },
    {
      sort: 'kd',
      messageId: top20KDMessageID,
      authorName: 'Топ 20\nпо K/D',
      seconds: 20000,
      status: 'main',
    },
    {
      sort: 'squad.seed',
      messageId: top20SeedMessageID,
      authorName: 'Топ 20 сидеров',
      seconds: 25000,
      status: 'main',
    },
  ];

  const results = await Promise.allSettled(
    statsConfig.map((config) =>
      leaderboard({
        channel: leaderboardChannelId,
        db,
        sort: config.sort,
        messageId: config.messageId,
        authorName: config.authorName,
        seconds: config.seconds,
        status: config.status,
      }),
    ),
  );
  results.forEach((result, index) => {
    if (result.status === 'rejected')
      console.error(
        `Main leaderboard ${statsConfig[index].sort}:`,
        result.reason,
      );
  });
}

export default top20StatsMain;
