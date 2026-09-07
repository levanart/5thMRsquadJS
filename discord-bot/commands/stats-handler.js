export const sendStatsError = async (interaction, logger = console) => {
  const message = { content: 'Произошла ошибка.' };

  try {
    if (interaction.deferred) {
      await interaction.editReply(message);
      return;
    }
    if (interaction.replied) {
      await interaction.followUp({ ...message, ephemeral: true });
      return;
    }
    await interaction.reply({ ...message, ephemeral: true });
  } catch (responseError) {
    logger.error(
      'Не удалось отправить сообщение об ошибке /stats:',
      responseError,
    );
  }
};

export const createStatsExecutor = ({
  statsChannelID,
  getDatabaseLink,
  getStatsBySteamID,
  getStatsByDiscordID,
  logger = console,
}) =>
  async function executeStats(interaction) {
    try {
      if (interaction.channelId !== statsChannelID) {
        return await interaction.reply({
          content: "Команда доступна только в канале 'Статистика'",
          ephemeral: true,
        });
      }

      await interaction.deferReply();
      const steamID = interaction.options.getString('steamid64');
      const dbLink = getDatabaseLink();

      if (steamID) {
        await getStatsBySteamID(dbLink, steamID, interaction);
      } else {
        await getStatsByDiscordID(dbLink, interaction.user.id, interaction);
      }
    } catch (error) {
      logger.error('Ошибка выполнения команды /stats:', error);
      await sendStatsError(interaction, logger);
    }
  };
