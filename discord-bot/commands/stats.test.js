import { afterEach, describe, expect, it, vi } from 'vitest';
import { createStatsExecutor, sendStatsError } from './stats-handler.js';

const statsChannelID = 'stats-channel';

const createInteraction = (steamId = null) => {
  const interaction = {
    channelId: statsChannelID,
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
  afterEach(() => vi.restoreAllMocks());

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
    const logger = { error: vi.fn() };
    interaction.reply.mockRejectedValueOnce(new Error('Discord unavailable'));

    await expect(sendStatsError(interaction, logger)).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledOnce();
  });
});

describe('/stats execution', () => {
  const createExecute = () => {
    const dependencies = {
      statsChannelID,
      getDatabaseLink: vi.fn().mockReturnValue('mongodb://test'),
      getStatsBySteamID: vi.fn(),
      getStatsByDiscordID: vi.fn(),
      logger: { error: vi.fn() },
    };
    return { dependencies, execute: createStatsExecutor(dependencies) };
  };

  afterEach(() => vi.restoreAllMocks());

  it('edits the deferred response when statistics loading fails', async () => {
    const interaction = createInteraction('76561190000000000');
    const { dependencies, execute } = createExecute();
    dependencies.getStatsBySteamID.mockRejectedValueOnce(
      new Error('Render failed'),
    );

    await execute(interaction);

    expect(interaction.deferReply).toHaveBeenCalledOnce();
    expect(interaction.editReply).toHaveBeenCalledWith({
      content: 'Произошла ошибка.',
    });
    expect(interaction.reply).not.toHaveBeenCalled();
    expect(dependencies.logger.error).toHaveBeenCalledWith(
      'Ошибка выполнения команды /stats:',
      expect.any(Error),
    );
  });

  it('loads statistics by SteamID after deferring the response', async () => {
    const interaction = createInteraction('76561190000000000');
    const { dependencies, execute } = createExecute();
    dependencies.getStatsBySteamID.mockResolvedValueOnce(undefined);

    await execute(interaction);

    expect(dependencies.getStatsBySteamID).toHaveBeenCalledWith(
      'mongodb://test',
      '76561190000000000',
      interaction,
    );
    expect(dependencies.getStatsByDiscordID).not.toHaveBeenCalled();
  });

  it('loads statistics by Discord ID when SteamID is omitted', async () => {
    const interaction = createInteraction();
    const { dependencies, execute } = createExecute();
    dependencies.getStatsByDiscordID.mockResolvedValueOnce(undefined);

    await execute(interaction);

    expect(dependencies.getStatsByDiscordID).toHaveBeenCalledWith(
      'mongodb://test',
      'discord-user',
      interaction,
    );
    expect(dependencies.getStatsBySteamID).not.toHaveBeenCalled();
  });

  it('replies immediately without querying statistics in another channel', async () => {
    const interaction = createInteraction();
    interaction.channelId = 'another-channel';
    const { dependencies, execute } = createExecute();

    await execute(interaction);

    expect(interaction.reply).toHaveBeenCalledWith({
      content: "Команда доступна только в канале 'Статистика'",
      ephemeral: true,
    });
    expect(interaction.deferReply).not.toHaveBeenCalled();
    expect(dependencies.getStatsBySteamID).not.toHaveBeenCalled();
    expect(dependencies.getStatsByDiscordID).not.toHaveBeenCalled();
  });
});
