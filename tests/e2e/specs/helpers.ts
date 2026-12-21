import { test, type Page, type Response } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

/** Opens a backoffice path (relative to /umbraco/) and waits for the backoffice to settle. */
export async function open(page: Page, path: string) {
	await page.goto(`/umbraco/${path}`);
	await page.waitForLoadState('networkidle');
}

/** The Micro section element; Playwright's CSS locators pierce open shadow roots. */
export const section = (page: Page) => page.locator('umb-micro-section');

/** Left edge (x) of each open sidebar modal's dialog, bottom layer first. */
export function modalEdges(page: Page) {
	return page.evaluate(() => {
		const find = (sel: string, root: ParentNode = document): Element | null => {
			const hit = root.querySelector(sel);
			if (hit) return hit;
			for (const el of root.querySelectorAll('*')) {
				if (el.shadowRoot) {
					const found = find(sel, el.shadowRoot);
					if (found) return found;
				}
			}
			return null;
		};
		const container = find('uui-modal-container');
		return Array.from(container?.children ?? [])
			.filter((el) => el.localName === 'uui-modal-sidebar')
			.map((el) => Math.round(el.shadowRoot!.querySelector('dialog')!.getBoundingClientRect().x));
	});
}

/** Clean starter kit content used by the tests. */
export const HOME = 'dcf18a51-6919-4cf8-89d1-36b94ce4d963';
export const FEATURES = 'a2807f32-ecd8-4110-9167-7dafeecd15c9';
/** The test sites' own page with a block grid, a single block and a rich text editor with blocks (src/TestSiteContent). */
export const BLOCKS = '4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d06';
/** The test sites' page whose collection lists List before Grid, with a custom Summary column. */
export const COLLECTION = '4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d0a';

/** The Umbraco major version of the site under test (MICRO_UMBRACO, default 19). */
export const UMBRACO = Number(process.env.MICRO_UMBRACO ?? 19);

/** How long a server write (save, publish, sort) may take before the test treats the server as stuck. */
const WRITE_TIMEOUT = 20_000;

/**
 * Runs `action`, then waits for the server to answer the `method` request to a path matching `path` that it sends.
 * If the server doesn't answer within 20 seconds, attaches what the site was doing (see `attachServerState`) and fails.
 */
export async function answered(page: Page, method: string, path: RegExp, action: () => Promise<unknown>): Promise<Response> {
	const response = page.waitForResponse(
		(r) => r.request().method() === method && path.test(new URL(r.url()).pathname),
		{ timeout: WRITE_TIMEOUT },
	);
	response.catch(() => {}); // Handled below; this stops an unhandled rejection if `action` throws first.
	await action();
	try {
		return await response;
	} catch {
		attachServerState();
		throw new Error(`The server didn't answer ${method} ${path} within ${WRITE_TIMEOUT / 1000} seconds.`);
	}
}

const captured = new Set<string>();

/**
 * Attaches the test site's thread stacks and pending async calls to the running test, once per test.
 * Needs MICRO_SITE_PID (the site's process id) and the dotnet-stack and dotnet-dump tools, as CI has; otherwise does nothing.
 * Async calls waiting on something that never completes hold no thread, so only the dump's `dumpasync` shows them.
 */
export function attachServerState() {
	const pid = process.env.MICRO_SITE_PID;
	const info = test.info();
	if (!pid || captured.has(info.testId)) return;
	captured.add(info.testId);
	const run = (name: string, file: string, args: string[]) => {
		const path = info.outputPath(name);
		let output: string;
		try {
			output = execFileSync(file, args, { encoding: 'utf8', timeout: 60_000, maxBuffer: 64 * 1024 * 1024 });
		} catch (error) {
			output = String(error);
		}
		writeFileSync(path, output);
		info.attachments.push({ name, path, contentType: 'text/plain' });
	};
	run('server-stacks.txt', 'dotnet-stack', ['report', '-p', pid]);
	const dump = info.outputPath('server.dmp');
	try {
		execFileSync('dotnet-dump', ['collect', '-p', pid, '-o', dump, '--type', 'Heap'], { timeout: 60_000 });
		run('server-async.txt', 'dotnet-dump', ['analyze', dump, '-c', 'dumpasync', '-c', 'exit']);
	} catch (error) {
		writeFileSync(info.outputPath('server-async.txt'), String(error));
	} finally {
		rmSync(dump, { force: true }); // About a gigabyte.
	}
}
