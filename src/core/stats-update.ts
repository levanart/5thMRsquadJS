import { Document } from 'mongodb';

// MongoDB update pipelines perform each counter change and its derived values
// atomically on the same document, even when multiple log events arrive together.
export const incrementStage = (inc: Record<string, number>): Document => ({
  $set: Object.fromEntries(
    Object.entries(inc).map(([field, value]) => [
      field,
      { $add: [{ $ifNull: [`$${field}`, 0] }, value] },
    ]),
  ),
});

export function counterUpdate(inc: Record<string, number>): Document[] {
  const kills = { $ifNull: ['$kills', 0] };
  const death = { $ifNull: ['$death', 0] };
  return [
    incrementStage(inc),
    {
      $set: {
        kd: {
          $cond: [
            { $gt: [death, 0] },
            { $round: [{ $divide: [kills, death] }, 2] },
            kills,
          ],
        },
      },
    },
  ];
}

export function gameUpdate(
  inc: Record<string, number>,
  field: string,
): Document[] {
  const stages = [incrementStage(inc)];
  if (!['won', 'lose', 'cmdwon', 'cmdlose'].includes(field)) return stages;
  const prefix = field.startsWith('cmd') ? 'cmd' : '';
  const won = { $ifNull: [`$matches.${prefix}won`, 0] };
  const lose = { $ifNull: [`$matches.${prefix}lose`, 0] };
  const total = { $add: [won, lose] };
  stages.push({
    $set: {
      [`matches.${prefix}matches`]: total,
      [`matches.${prefix}winrate`]: {
        $cond: [
          { $gt: [total, 0] },
          { $round: [{ $multiply: [{ $divide: [won, total] }, 100] }, 3] },
          0,
        ],
      },
    },
  });
  return stages;
}
