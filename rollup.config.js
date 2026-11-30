import typescript from '@rollup/plugin-typescript';
import { createRequire, isBuiltin } from 'node:module';
import { dts } from 'rollup-plugin-dts';

const npmDependencies = new Set(
  Object.keys(createRequire(import.meta.url)('./package.json').dependencies),
);

const config = [
  {
    input: 'src/index.ts',
    external: (id) => isBuiltin(id) || npmDependencies.has(id),
    output: {
      dir: 'lib',
    },
    plugins: [typescript()],
  },
  {
    input: './lib/types/index.d.ts',
    output: [{ file: 'lib/index.d.ts', format: 'es' }],
    plugins: [dts()],
  },
];

export default config;
