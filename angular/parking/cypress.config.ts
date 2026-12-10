import { defineConfig } from 'cypress';

export default defineConfig({
    expose: { DEMO_MODE: 'no', ALLOW_WRITES: 'no' },
  e2e: {
    baseUrl: 'http://localhost:4200',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: false,
    video: true, // queda en cypress/videos: evidencia para el informe
    screenshotOnRunFailure: true,
  },
});