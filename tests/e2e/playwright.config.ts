import { defineConfig, devices } from '@playwright/test';

// Run against a running test site: `dotnet run --project src/Umbraco.Community.Micro.TestSite`.
// Override with MICRO_BASE_URL, MICRO_USER and MICRO_PASSWORD.
const baseURL = process.env.MICRO_BASE_URL ?? 'http://localhost:5050';

export default defineConfig({
	testDir: './specs',
	timeout: 60_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	workers: 1,
	reporter: [['list']],
	use: { baseURL, trace: 'off', ignoreHTTPSErrors: true },
	projects: [
		{ name: 'setup', testMatch: /auth\.setup\.ts/ },
		{
			name: 'phone',
			testMatch: /phone\..*\.spec\.ts/,
			dependencies: ['setup'],
			use: {
				viewport: { width: 390, height: 844 },
				isMobile: true,
				hasTouch: true,
				storageState: '.auth/state.json',
			},
		},
		{
			name: 'desktop',
			testMatch: /desktop.*\.spec\.ts/,
			dependencies: ['setup'],
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, storageState: '.auth/state.json' },
		},
	],
});
