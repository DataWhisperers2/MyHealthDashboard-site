import { defineConfig } from 'vitest/config';

// Only for the tests. The site itself has nothing to build.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['test/*.test.js'],
    coverage: { include: ['site.js', 'guide.js'], reporter: ['text'], thresholds: { 100: true } },
  },
});
