import { getCollection } from './database.js';
import getSteamId64 from './getSteamID64.js';

async function getSteamIdFormSubmit(interaction, steamLink, dbLink, steamApi) {
  const discordId = interaction.user.id;
  await interaction.deferReply({ ephemeral: true });
  try {
    const steamId = await getSteamId64(steamApi, steamLink);
    if (!steamId) {
      return await interaction.editReply({
        content:
          'Проверьте правильность ввода STEAMID64 / Ссылки на профиль STEAM!',
      });
    }
    if (steamId) {
      const collection = await getCollection(dbLink);
      const existingDiscord = await collection.findOne({
        discordid: discordId,
      });
      const existingSteam = await collection.findOne({ _id: steamId });

      if (!existingSteam) {
        return await interaction.editReply({
          content:
            'Пользователь не найден в списках игроков, проверьте правильность ввода Steam профиля',
        });
      }

      if (existingSteam && existingSteam.discordid === discordId) {
        return await interaction.editReply({
          content:
            'Указанный Steam профиль уже привязан к вашему Discord аккаунту!',
        });
      }

      if (existingSteam && existingSteam.discordid) {
        return await interaction.editReply({
          content:
            'Указанный Steam профиль уже привязан к другому Discord аккаунту. Если это ваш SteamID, обратитесь к администратору сервера.',
        });
      }

      if (existingDiscord && existingDiscord._id) {
        return await interaction.editReply({
          content: 'Ваш Discord аккаунт уже привязан к другому Steam профилю!',
        });
      }

      const filter = {
        _id: steamId,
        $or: [
          { discordid: { $exists: false } },
          { discordid: null },
          { discordid: '' },
        ],
      };

      const update = {
        $set: {
          discordid: discordId,
        },
      };

      const result = await collection.updateOne(filter, update);
      if (!result.matchedCount)
        return await interaction.editReply({
          content: 'Профиль уже привязан или был изменён. Попробуйте снова.',
        });

      return await interaction.editReply({
        content:
          'Steam профиль успешно привязан к аккаунту. Теперь вы можете получить статистику командой /stats в канале статистики.',
      });
    }
  } catch (e) {
    console.error('Error in steamIdFormSubmit:', e);
    await interaction.editReply({
      content: 'Ошибка при привязке Steam ID. Попробуйте позже.',
    });
  }
}

export default getSteamIdFormSubmit;
