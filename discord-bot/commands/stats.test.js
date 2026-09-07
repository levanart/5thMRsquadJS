import { afterEach, describe, expect, it, vi } from 'vitest';
import options from '../config.js';

const statsMocks = vi.hoisted(() => ({
  bySteamId: vi.fn(),
  byDiscordId: vi.fn(),
}));

vi.mock('../utility/getStatsOnDiscord.js', () => ({
  default: statsMocks.bySteamId,
}));

vi.mock('../utility/getStatsOnDiscordWithoutSteamID.js', () => ({
  default: statsMocks.byDiscordId,
}));

import statsCommand, { sendStatsError } from './stats.js';

const createInteraction = (steamId = null) => {
  const interaction = {
    channelId: options.statsChannelID,
    deferred: false,
    replied: false,
    user: { id: 'discord-user' },
    options: { getString: vi.fn().mockReturnValue(steamId) },
    reply: vi.fn(),
    deferReply: vi.fn(),
    editReply: vi.fn(),
    followUp: vi.fn(),
  };

  interaction.reply.mockImplementation(async () => {
    interaction.replied = true;
  });
  interaction.deferReply.mockImplementation(async () => {
    interaction.deferred = true;
  });
  interaction.editReply.mockImplementation(async () => {
    interaction.replied = true;
  });
  interaction.followUp.mockResolvedValue(undefined);

  return interaction;
};

describe('/stats error responses', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    statsMocks.bySteamId.mockReset();
    statsMocks.byDiscordId.mockReset();
  });

  it('uses reply before the interaction is acknowledged', async () => {
    const interaction = createInteraction();

    await sendStatsError(interaction);

    expect(interaction.reply).toHaveBeenCalledWith({
      content: 'Произошла ошибка.',
      ephemeral: true,
    });
    expect(interaction.editReply).not.toHaveBeenCalled();
    expect(interaction.followUp).not.toHaveBeenCalled();
  });

  it('uses editReply after deferReply', async () => {
    const interaction = createInteraction();
    interaction.deferred = true;

    await sendStatsError(interaction);

    expect(interaction.editReply).toHaveBeenCalledWith({
      content: 'Произошла ошибка.',
    });
    expect(interaction.reply).not.toHaveBeenCalled();
    expect(interaction.followUp).not.toHaveBeenCalled();
  });

  it('uses an ephemeral followUp after an initial reply', async () => {
    const interaction = createInteraction();
    interaction.replied = true;

    await sendStatsError(interaction);

    expect(interaction.followUp).toHaveBeenCalledWith({
      content: 'Произошла ошибка.',
      ephemeral: true,
    });
    expect(interaction.reply).not.toHaveBeenCalled();
    expect(interaction.editReply).not.toHaveBeenCalled();
  });

  it('does not rethrow when Discord rejects the error response', async () => {
    const interaction = createInteraction();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    interaction.reply.mockRejectedValueOnce(new Error('Discord unavailable'));

    await expect(sendStatsError(interaction)).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalledOnce();
  });
});

describe('/stats execution', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    statsMocks.bySteamId.mockReset();
    statsMocks.byDiscordId.mockReset();
  });

  it('edits the deferred response when statistics loading fails', async () => {
    const interaction = createInteraction('76561190000000000');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    statsMocks.bySteamId.mockRejectedValueOnce(new Error('Render failed'));

    await statsCommand.execute(interaction);

    expect(interaction.deferReply).toHaveBeenCalledOnce();
    expect(interaction.editReply).toHaveBeenCalledWith({
      content: 'Произошла ошибка.',
    });
    expect(interaction.reply).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      'Ошибка выполнения команды /stats:',
      expect.any(Error),
    );
  });

  it('loads statistics by SteamID after deferring the response', async () => {
    const interaction = createInteraction('76561190000000000');
    statsMocks.bySteamId.mockResolvedValueOnce(undefined);

    await statsCommand.execute(interaction);

    expect(statsMocks.bySteamId).toHaveBeenCalledWith(
      process.env.DBLINK,
      '76561190000000000',
      interaction,
    );
    expect(statsMocks.byDiscordId).not.toHaveBeenCalled();
  });

  it('loads statistics by Discord ID when SteamID is omitted', async () => {
    const interaction = createInteraction();
    statsMocks.byDiscordId.mockResolvedValueOnce(undefined);

    await statsCommand.execute(interaction);

    expect(statsMocks.byDiscordId).toHaveBeenCalledWith(
      process.env.DBLINK,
      'discord-user',
      interaction,
    );
    expect(statsMocks.bySteamId).not.toHaveBeenCalled();
  });
});
