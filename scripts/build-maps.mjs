import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../src/core/maps/', import.meta.url));
const target = fileURLToPath(new URL('../lib/', import.meta.url));
const tag = chalk.yellow('[SquadJS]');

fs.mkdirSync(target, { recursive: true });
console.log(tag, chalk.green('Build JSON files'));
for (const file of fs.readdirSync(source, { withFileTypes: true })) {
  if (!file.isFile() || path.extname(file.name) !== '.json') continue;
  fs.copyFileSync(path.join(source, file.name), path.join(target, file.name));
  console.log(tag, chalk.green(`JSON File: ${file.name}`));
}
console.log(tag, chalk.green('Built JSON files'));
