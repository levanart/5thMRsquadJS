import { readFileSync } from 'node:fs';

export const squadAssets = JSON.parse(
  readFileSync(
    new URL('../../src/core/maps/squad-assets.json', import.meta.url),
    'utf8',
  ),
);

export const assetKey = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/_c(?:_\d+)?$/, '');
export const numberValue = (value) => {
  try {
    const number = Number(value ?? 0);
    return Number.isFinite(number) && number > 0 ? number : 0;
  } catch {
    return 0;
  }
};
