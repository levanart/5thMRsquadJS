import fs from 'fs';
import path from 'path';
import url from 'url';
import { TLogger, TMaps } from '../../types';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const isTeam = (value: unknown): boolean =>
  isRecord(value) &&
  Object.values(value).every(
    (factions) =>
      isRecord(factions) &&
      Object.values(factions).every(
        (units) =>
          Array.isArray(units) &&
          units.every((unit) => typeof unit === 'string' && !!unit),
      ),
  );

// Empty teams are supported for custom layers, e.g. heli training without faction selection.
export function validateMaps(data: unknown): TMaps {
  if (!isRecord(data) || !Object.keys(data).length)
    throw new Error('Map catalog is empty or invalid');
  for (const [name, map] of Object.entries(data)) {
    if (
      !isRecord(map) ||
      !(
        isTeam(map['Team1 / Team2']) ||
        (isTeam(map.Team1) && isTeam(map.Team2))
      )
    ) {
      throw new Error(`Map "${name}" has an invalid team structure`);
    }
  }
  return data as TMaps;
}

export const initMaps = async (
  mapsName: string,
  logger: TLogger,
): Promise<TMaps> => {
  logger.log('Loading maps');

  const filePath = path.resolve(__dirname, mapsName);

  try {
    const maps = validateMaps(JSON.parse(fs.readFileSync(filePath, 'utf-8')));
    logger.log(`Loaded ${Object.keys(maps).length} maps`);
    return maps;
  } catch (err) {
    const error = new Error(
      `Could not load map catalog "${mapsName}": ${String(err)}`,
    );
    logger.error(error.message);
    throw error;
  }
};
