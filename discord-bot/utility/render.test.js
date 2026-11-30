import { describe, expect, it, vi } from 'vitest';
import './fonts.js';
import { renderStatsCard } from './getStatsOnDiscord.js';

describe('native canvas rendering', () => {
  it('renders a full-size PNG even without any matches, roles or weapons', async () => {
    const interaction = { editReply: vi.fn().mockResolvedValue(undefined) };
    await renderStatsCard({ name: 'Новый игрок 123' }, interaction);
    const image = interaction.editReply.mock.calls[0][0].files[0].attachment;
    expect(Buffer.isBuffer(image)).toBe(true);
    expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(image.readUInt32BE(16)).toBe(2560);
    expect(image.readUInt32BE(20)).toBe(1440);
  });
  it('renders a new game item with no corresponding icon', async () => {
    const interaction = { editReply: vi.fn().mockResolvedValue(undefined) };
    await renderStatsCard(
      {
        name: 'Игрок с длинным ником 123',
        kills: 10,
        death: 3,
        weapons: { BP_Malyuk_556_Yoloson_Foregrip: 10 },
        roles: { PLANMC_95_Rifleman_01: 12 },
        squad: { timeplayed: 15 },
      },
      interaction,
    );
    expect(interaction.editReply).toHaveBeenCalledOnce();
  });
});
