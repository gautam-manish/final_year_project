import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The API tests share one test database, so test files run one after another.
    fileParallelism: false,
    setupFiles: ['./tests/setup.js'],
    testTimeout: 20000,
  },
});
