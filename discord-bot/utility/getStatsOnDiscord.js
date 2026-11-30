import { createCanvas } from 'canvas';
import { AttachmentBuilder } from 'discord.js';
import calcVehicleKills from './calcVehicleKills.js';
import calcVehicleTime from './calcVehicleTime.js';
import { getCollection } from './database.js';
import getExp from './getExp.js';
import { imagePath } from './paths.js';
import { drawFitText, drawImage } from './render.js';
import { formatMinutes, statsView } from './statsView.js';

export async function renderStatsCard(rawUser, interaction) {
  const user = statsView(rawUser);
  const { artillery: artillerySum, knives: knifeSum, favourite, role } = user;
  const time = formatMinutes(user.squad.timeplayed);
  const roleTime1 = formatMinutes(role?.minutes);
  const leader = formatMinutes(user.squad.leader);
  const cmd = formatMinutes(user.squad.cmd);
  const vehicle = await calcVehicleTime(rawUser.possess);
  const vehicleKills = await calcVehicleKills(rawUser.weapons);
  const heliTime = formatMinutes(vehicle[1]);
  const heavyTime = formatMinutes(vehicle[0]);
  const exp = getExp(rawUser);
  const rank = exp.rankImg;
  const width = 2560;
  const height = 1440;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  await drawImage(ctx, imagePath('stats.jpg'), 0, 0, 2560, 1440);
  await drawImage(ctx, imagePath(`${rank}.png`), 79, 296, 78, 44);
  const weaponIcon = favourite?.name.toLowerCase();
  if (weaponIcon && /^[a-z0-9 -]+$/.test(weaponIcon))
    await drawImage(
      ctx,
      imagePath('weapons', `${weaponIcon}.png`),
      93,
      1224,
      260,
      130,
      true,
    );
  if (role?.icon)
    await drawImage(
      ctx,
      imagePath(`Icon_${role.icon}_kit.png`),
      770,
      1235,
      107,
      107,
      true,
    );
  await drawImage(ctx, imagePath(`${exp.img}.png`), 1644, 0);

  ctx.font = '162px Akony';
  ctx.fillStyle = 'rgba(255, 255, 255, 0)'; // Полностью прозрачный текст
  ctx.strokeStyle = '#E17F38'; // Цвет обводки
  ctx.lineWidth = 3; // Толщина обводки
  ctx.strokeText(user.name, -40, 191); // Имя задний фон

  ctx.fillStyle = '#efefef';
  ctx.font = '111px Akony';
  drawFitText(ctx, user.name, 2400, 111, 72, 227); // Имя основное

  ctx.font = '42px Inter-bold';
  ctx.fillText(
    `${exp.rankStr.toUpperCase()} ${user.name.toUpperCase()}`,
    175,
    333,
  ); // Звание + ник

  ctx.font = '48px Inter-light';
  ctx.fillText(exp.expProgress, 1371, 449); // Прогресс экспы

  ctx.font = '40px Inter-bold';
  ctx.fillText('K/D', 111, 583);
  ctx.fillText('УБИЙСТВ', 514, 583);
  ctx.fillText('ВИНРЕЙТ', 917, 583);
  ctx.fillText('ВСЕГО ЧАСОВ', 1320, 583);

  ctx.font = '62px Inter-bold';
  ctx.fillText(user.kd.toString(), 111, 647); // КД
  ctx.fillText(user.kills.toString(), 514, 647); // Убийств
  ctx.fillText(`${Math.floor(user.matches.winrate)}%`, 917, 647); // % Побед
  ctx.fillText(time, 1320, 647); // Всего часов

  ctx.font = '38px Inter-bold';
  ctx.fillStyle = '#1E1E1E';
  ctx.fillText('Смертей', 111, 763);
  ctx.fillText('Ножом', 514, 763);
  ctx.fillText('Всего игр', 917, 763);
  ctx.fillText('Сквадной', 1320, 763);

  ctx.fillText('Помощи', 111, 924);
  ctx.fillText('Техникой', 514, 924);
  ctx.fillText('Побед', 917, 924);
  ctx.fillText('CMD', 1320, 924);

  ctx.fillText('Тимкиллы', 111, 1085);
  ctx.fillText('Артилерией', 514, 1085);
  ctx.fillText('Поражений', 917, 1085);
  ctx.fillText('Мехвод', 1320, 1085);
  ctx.fillText('Пилот', 1320, 1246);

  ctx.font = '56px Inter-bold';
  ctx.fillText(user.death.toString(), 111, 827); // Смертей
  ctx.fillText(knifeSum, 514, 827); // Ножом
  ctx.fillText(user.matches.matches, 917, 827); // Всего игр
  ctx.fillText(leader, 1320, 827); // Свадной
  ctx.fillText(user.revives.toString(), 111, 988); // Помощь
  ctx.fillText(`${Math.floor(vehicleKills)}`, 514, 988); // Техникой
  ctx.fillText(user.matches.won.toString(), 917, 988); //Побед
  ctx.fillText(cmd, 1320, 988); // ЦМД
  ctx.fillText(user.teamkills.toString(), 111, 1149); // Тимкилы
  ctx.fillText(artillerySum, 514, 1149); //Артилерией
  ctx.fillText(user.matches.lose.toString(), 917, 1149); //Поражений
  ctx.fillText(heavyTime, 1320, 1149); // Мехвод
  ctx.fillText(heliTime, 1320, 1310); // Пилот

  ctx.font = '40px Inter-bold';
  ctx.fillStyle = '#D9D9D9';
  ctx.textAlign = 'right';
  ctx.fillText(`${favourite?.count ?? 0} УБИЙСТВА`, 696, 1280);
  ctx.fillText(`${roleTime1} ВРЕМЯ`, 1200, 1280);

  ctx.font = '40px Inter-regular';
  ctx.fillText(favourite?.name ?? 'Нет данных', 696, 1327, 550);
  ctx.fillText(role?.name || 'Нет данных', 1200, 1327, 430);

  const x0 = 81;
  const y0 = 409;
  const width1 = 1260;
  const height1 = 44;

  const pct = exp.rankPct;
  ctx.fillStyle = '#E17F38';
  ctx.fillRect(x0, y0, width1 * pct, height1);
  ctx.lineWidth = 2; // Толщина линии обводки
  ctx.strokeRect(x0, y0, width1, height1);

  const buffer = canvas.toBuffer('image/png');
  const imageToSend = new AttachmentBuilder(buffer, { name: 'stats.png' });
  await interaction.editReply({
    files: [imageToSend],
    components: [],
    content: null,
  });
}

async function getStatsOnDiscord(dblink, steamId, interaction) {
  const collection = await getCollection(dblink);
  const user = await collection.findOne({ _id: steamId });
  if (!user)
    return interaction.editReply({ content: 'Игрок не найден в базе данных.' });
  await renderStatsCard(user, interaction);
}
export default getStatsOnDiscord;
