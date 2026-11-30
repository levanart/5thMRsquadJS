import { assetKey, numberValue, squadAssets } from './gameData.js';

const oldMelee = new Set([
  'socp',
  'ak74bayonet',
  'm9bayonet',
  'g3bayonet',
  'bayonet2000',
  'akmbayonet',
  'sa80bayonet',
  'qnl-95',
  'okc-3s',
]);
const melee = new Set(squadAssets.melee.map(assetKey));

export function formatMinutes(value) {
  const minutes = Math.floor(numberValue(value));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return (
    [
      days && `${days}д`,
      hours && `${hours}ч`,
      minutes % 60 && `${minutes % 60}м`,
    ]
      .filter(Boolean)
      .join(' ') || '0м'
  );
}

export function weaponName(key) {
  const known = squadAssets.items[assetKey(key)];
  if (typeof known === 'string') return known;
  const parts = String(key ?? '')
    .replace(/^BP_/i, '')
    .replace(/_C(?:_\d+)?$/i, '')
    .split('_');
  if (parts[0]?.toLowerCase() === 'projectile' && parts[1])
    return `${parts[0]} ${parts[1]}`;
  return parts[0] || 'Неизвестно';
}

export function summarizeWeapons(weapons) {
  const groups = new Map();
  let artillery = 0;
  let knives = 0;
  for (const [key, count] of Object.entries(weapons ?? {})) {
    const value = numberValue(count);
    if (!value) continue;
    const label = weaponName(key);
    const normalized = label.toLowerCase();
    if (normalized === 'projectile 155mm' || normalized === 'heavy')
      artillery += value;
    else {
      const group = groups.get(normalized) ?? { name: label, count: 0 };
      group.count += value;
      groups.set(normalized, group);
    }
    if (
      melee.has(assetKey(key)) ||
      oldMelee.has(normalized) ||
      /bayonet|_knife/i.test(key)
    )
      knives += value;
  }
  const favourite = [...groups.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  )[0];
  return { favourite, artillery, knives };
}

export function statsView(raw = {}) {
  const user = raw ?? {};
  const name = String(user.name ?? '').trim() || 'Игрок';
  const counter = (key) => numberValue(user[key]);
  const squad = Object.fromEntries(
    ['timeplayed', 'leader', 'cmd', 'seed'].map((key) => [
      key,
      numberValue(user.squad?.[key]),
    ]),
  );
  const matches = Object.fromEntries(
    ['matches', 'won', 'lose', 'winrate'].map((key) => [
      key,
      numberValue(user.matches?.[key]),
    ]),
  );
  const weapons = summarizeWeapons(user.weapons);
  const roles = new Map();
  const tokens = new Set(squadAssets.roles);
  for (const [key, value] of Object.entries(user.roles ?? {})) {
    const parts = key.toLowerCase().split('_').filter(Boolean);
    const token = parts.find((part) => tokens.has(part)) || parts.join('');
    const icon = (
      ['sapper', 'saboteur'].includes(token) ? 'engineer' : token
    ).replace(/[^a-z0-9-]/g, '');
    if (icon && numberValue(value) > 0)
      roles.set(icon, (roles.get(icon) ?? 0) + numberValue(value));
  }
  const role = [...roles].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0];
  const roleIcon = role?.[0];
  return {
    name,
    kills: counter('kills'),
    death: counter('death'),
    revives: counter('revives'),
    teamkills: counter('teamkills'),
    kd: counter('kd'),
    squad,
    matches,
    favourite: weapons.favourite,
    artillery: weapons.artillery,
    knives: weapons.knives,
    role: role
      ? { name: roleIcon.toUpperCase(), icon: roleIcon, minutes: role[1] }
      : undefined,
  };
}
