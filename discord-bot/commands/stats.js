import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { config } from 'dotenv';
import options from '../config.js';
import getStatsOnDiscord from '../utility/getStatsOnDiscord.js';
import getStatsOnDiscordWithoutSteamID from '../utility/getStatsOnDiscordWithoutSteamID.js';
import { createStatsExecutor } from './stats-handler.js';
config();

const { statsChannelID } = options;

const statsCommand = new SlashCommandBuilder()
  .setName('stats')
  .setDescription('Получить статистику игрока')
  .setDefaultMemberPermissions(PermissionFlagsBits.RequestToSpeak);

statsCommand.addStringOption((option) =>
  option
    .setName('steamid64')
    .setDescription('Введите 17 цифр steamID64 для получения статистики игрока')
    .setRequired(false)
    .setMaxLength(17)
    .setMinLength(17),
);

const execute = createStatsExecutor({
  statsChannelID,
  getDatabaseLink: () => process.env.DBLINK,
  getStatsBySteamID: getStatsOnDiscord,
  getStatsByDiscordID: getStatsOnDiscordWithoutSteamID,
});

export default { data: statsCommand, execute };
