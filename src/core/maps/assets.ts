import { readFileSync } from 'node:fs';

type GameVehicleClass = 'logi' | 'transport' | 'heli' | 'armor';

// scripts/build-maps.mjs copies this versioned data next to the compiled bundle.
export const squadAssets = JSON.parse(
  readFileSync(new URL('./squad-assets.json', import.meta.url), 'utf8'),
) as {
  version: string;
  vehicles: Record<string, GameVehicleClass>;
  melee: string[];
  roles: string[];
  items: Record<string, string>;
  factions: Record<string, string>;
};

export const assetKey = (name: string): string =>
  name.toLowerCase().replace(/_c(?:_\d+)?$/, '');
