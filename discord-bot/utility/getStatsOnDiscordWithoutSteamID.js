import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { getCollection } from './database.js';
import { renderStatsCard } from './getStatsOnDiscord.js';

async function getStatsOnDiscordWithoutSteamID(dblink, discordid, interaction) {
  const collection = await getCollection(dblink);
  const user = await collection.findOne({ discordid: discordid });

  if (!user) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('AddSteam')
        .setLabel('Привязать Steam ID')
        .setStyle(ButtonStyle.Success),
    );

    await interaction.editReply({
      content:
        'Игрок не найден в базе данных. Пожалуйста, привяжите свой Steam ID к Discord, нажав кнопку ниже.',
      components: [row],
    });
    return;
  }

  await renderStatsCard(user, interaction);
}

export default getStatsOnDiscordWithoutSteamID;
