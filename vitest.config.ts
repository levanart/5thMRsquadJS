import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'discord-bot/**/*.test.js'],
    clearMocks: true,
    restoreMocks: true,
  },
});
