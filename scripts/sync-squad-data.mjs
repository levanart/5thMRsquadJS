// Derive only game identifiers and availability from a local Squad SDK export.
// No network access or production configuration changes are required.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const mapsPath = new URL('../src/core/maps/vanilla.json', import.meta.url);
const assetsPath = new URL(
  '../src/core/maps/squad-assets.json',
  import.meta.url,
);
const modes = new Set([
  'AAS',
  'RAAS',
  'Invasion',
  'Seed',
  'Skirmish',
  'Insurgency',
  'TerritoryControl',
  'Destruction',
  'Fireteam',
]);

const vehicleTypes = {
  UH: 'heli',
  AH: 'heli',
  LOGI: 'logi',
  TRAN: 'transport',
  MRAP: 'transport',
  ULTV: 'transport',
  LTV: 'transport',
  APC: 'armor',
  MBT: 'armor',
  IFV: 'armor',
  SPA: 'armor',
  SPAA: 'armor',
  MGS: 'armor',
  RSV: 'armor',
  TD: 'armor',
};

const roleTokens = new Set([
  'recruit',
  'sl',
  'slcrewman',
  'slpilot',
  'medic',
  'rifleman',
  'ar',
  'grenadier',
  'lat',
  'hat',
  'marksman',
  'machinegunner',
  'engineer',
  'crewman',
  'pilot',
  'raider',
  'sniper',
  'sapper',
  'scout',
  'unarmed',
]);
const itemCategories = new Set([
  'Rifles',
  'Pistols',
  'Melee',
  'GrenadeLaunchers',
  'Grenades',
  'RocketLaunchers',
  'MachineGuns',
  'SubmachineGuns',
]);

function defaultType(unit) {
  // Seed and Skirmish suffixes describe presets, not RCON unit names.
  const parts = unit.replace(/_(Seed|Skirmish)$/, '').split('_');
  return parts[0] === 'FSTemplate' ? 'CombinedArms' : parts.at(-1);
}

export function buildGameData(source, previous = {}) {
  if (
    !Array.isArray(source?.Maps) ||
    !source?.Units ||
    !Array.isArray(source?.Roles)
  ) {
    throw new Error('Expected Squad SDK export with Maps, Units and Roles');
  }
  const alliances = new Map(
    Object.values(source.Units).map((u) => [u.factionID, u.alliance]),
  );
  const maps = {};
  const retained = [];
  for (const layer of source.Maps) {
    if (!modes.has(layer.gamemode) || !layer.factions?.length) continue;
    const layerName = layer.rawName;
    if (!/^[a-zA-Z0-9_]+$/.test(layerName) || Object.hasOwn(maps, layerName)) {
      throw new Error(`Invalid or duplicate layer: ${layerName}`);
    }
    if (
      layer.factions.some((f) => !f.defaultUnit || !source.Units[f.defaultUnit])
    ) {
      // Some SDK Fireteam templates have incomplete faction metadata.
      if (layer.gamemode === 'Fireteam' && previous[layerName]) {
        retained.push(layerName);
        maps[layerName] = previous[layerName];
        continue;
      }
      throw new Error(`Incomplete unit data: ${layerName}`);
    }
    const split =
      layer.separatedFactionsList ||
      layer.factions.some((f) => f.availableOnTeams?.length !== 2);
    const entry = split ? { Team1: {}, Team2: {} } : { 'Team1 / Team2': {} };
    for (const faction of layer.factions) {
      const alliance = alliances.get(faction.factionId);
      if (
        !alliance ||
        !faction.availableOnTeams?.length ||
        !Array.isArray(faction.types)
      ) {
        throw new Error(
          `Incomplete faction data: ${layerName}/${faction.factionId}`,
        );
      }
      const units = [
        ...new Set([...faction.types, defaultType(faction.defaultUnit)]),
      ];
      const teams = split
        ? faction.availableOnTeams.map((n) => `Team${n}`)
        : ['Team1 / Team2'];
      for (const team of teams) {
        if (!entry[team]) throw new Error(`Invalid team ${team}`);
        const group = (entry[team][alliance] ??= {});
        group[faction.factionId] = units;
      }
    }
    if (Object.values(entry).some((t) => !Object.keys(t).length))
      throw new Error(`Empty team: ${layerName}`);
    maps[layerName] = entry;
  }
  // Retain legacy Fireteam entries only (their server availability must be verified).
  for (const [name, entry] of Object.entries(previous)) {
    if (!Object.hasOwn(maps, name) && /_FT_\d+$/.test(name)) {
      maps[name] = entry;
      retained.push(name);
    }
  }
  const vehicles = new Map();
  for (const unit of Object.values(source.Units)) {
    for (const vehicle of unit.vehicles ?? []) {
      const type = vehicleTypes[vehicle.vehType];
      if (!type) continue;
      for (const name of vehicle.classNames ?? []) {
        const key = name.toLowerCase().replace(/_c$/, '');
        // Do not silently pick an arbitrary type for a conflicting asset.
        if (!vehicles.has(key)) vehicles.set(key, type);
        else if (vehicles.get(key) !== type) vehicles.set(key, null);
      }
    }
  }
  const inventory = new Map();
  const roleNames = new Set();
  for (const role of source.Roles) {
    const token = role.rowName
      .toLowerCase()
      .split('_')
      .find((part) => roleTokens.has(part));
    if (token) roleNames.add(token);
    for (const item of role.inventory ?? []) {
      const category = item.objectPath?.split('/')[4];
      if (!itemCategories.has(category) || !item.className) continue;
      const label = item.className.replace(/^BP_|_C$/gi, '');
      const parts = label.split('_');
      const group =
        category === 'Melee'
          ? parts
              .slice(0, /bayonet|knife/i.test(parts[1] ?? '') ? 2 : 1)
              .join(' ')
          : parts[0];
      inventory.set(item.className.toLowerCase().replace(/_c$/, ''), group);
    }
  }
  const assets = {
    retainedLegacyLayers: retained.sort(),
    factions: Object.fromEntries(
      Object.values(source.Units)
        .map((unit) => [unit.factionName, unit.factionID])
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
    vehicles: Object.fromEntries(
      [...vehicles]
        .filter(([, type]) => type)
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
    melee: [...new Set(source.MeleeWeapons ?? [])].sort(),
    roles: [...roleNames].sort(),
    items: Object.fromEntries(
      [...inventory].sort(([a], [b]) => a.localeCompare(b)),
    ),
  };
  return { maps, assets };
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [, , input, version, revision] = process.argv;
  if (!input || !version || !revision)
    throw new Error(
      'Usage: node scripts/sync-squad-data.mjs <layers.json> <game version> <source revision>',
    );
  const raw = readFileSync(input, 'utf8');
  const { maps, assets } = buildGameData(
    JSON.parse(raw),
    JSON.parse(readFileSync(mapsPath, 'utf8')),
  );
  if (Object.keys(maps).length < 100)
    throw new Error('Refusing to replace full map catalog with partial export');
  const json = (value) => JSON.stringify(value, null, 2) + '\n';
  writeFileSync(mapsPath, json(maps));
  writeFileSync(
    assetsPath,
    json({
      version,
      revision,
      sha256: createHash('sha256').update(raw).digest('hex'),
      ...assets,
    }),
  );
  console.log(
    `${Object.keys(maps).length} layers, ${Object.keys(assets.vehicles).length} vehicle identifiers; legacy: ${assets.retainedLegacyLayers.join(', ')}`,
  );
}
