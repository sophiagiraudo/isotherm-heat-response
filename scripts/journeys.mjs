import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
// Run against a dev or preview server: BASE_URL=http://localhost:5173 npm run test:e2e
const base = process.env.BASE_URL ?? 'http://localhost:5173';
await p.addInitScript(() => { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('isotherm:prefs', JSON.stringify({ state: { lang: 'en', introSeen: true }, version: 0 })); sessionStorage.setItem('x', '1'); } });
const log = (...a) => console.log('✓', ...a);
// J1 triage
await p.goto(base + '/');
const worst0 = await p.locator('.keyfig__num').innerText();
await p.getByRole('button', { name: /^Thursday/ }).click();
await p.locator('.watch__link').first().click();
await p.waitForURL(/atlas\?d=/);
log('J1 briefing → atlas', p.url().split('?')[1], 'worst', worst0);
await p.getByRole('button', { name: /^Plan for / }).click();
await p.waitForURL(/planner/);
// J2 plan: change first 'Usual' cell of an open site on Thu+Fri, assign team
const before = await p.locator('.planner__metrics .stat__value').first().innerText();
const cells = p.locator('tbody tr').first().locator('.loom__cell');
await cells.nth(3).click(); await cells.nth(3).click(); // Thu → extended → 24h
await cells.nth(4).click(); await cells.nth(4).click();
await p.locator('.teams__select').nth(3).selectOption({ index: 1 });
await p.locator('.teams__select').nth(4).selectOption({ index: 1 });
const after = await p.locator('.planner__metrics .stat__value').first().innerText();
log('J2 worst people', before, '→', after);

await p.getByRole('button', { name: 'Activate plan' }).click();
await p.getByRole('dialog').getByRole('button', { name: 'Activate' }).click();
await p.getByRole('link', { name: /Decisions/ }).first().click();
await p.waitForURL(/log/);
await p.waitForTimeout(500); log('J2 log entries', await p.locator('.timeline__item').count(), await p.locator('.activeplan__name').innerText());

// J3 sites edit + undo
await p.goto(base + '/sites');

await p.locator('.stable__name', { hasText: 'Harbourside Library' }).click();
await p.getByRole('dialog').getByRole('radio', { name: 'Out of service' }).check();
await p.getByRole('dialog').getByRole('button', { name: 'Save changes' }).click();
const status = await p.locator('tr', { hasText: 'Harbourside Library' }).locator('.stable__status').innerText();
log('J3 status after edit', status);

await p.getByRole('button', { name: 'Undo' }).click();
log('J3 status after undo', await p.locator('tr', { hasText: 'Harbourside Library' }).locator('.stable__status').innerText());
// filter empty state
await p.getByRole('searchbox').fill('zzz');
log('empty state', await p.getByText('No centres match these filters.').count());
// persistence
await p.reload();
log('persist active plan after reload', await p.locator('.mast__plan').innerText().catch(() => 'hidden'));
// keyboard: palette
await p.keyboard.press('Control+k');
await p.keyboard.type('Kestrel');
await p.keyboard.press('Enter');
await p.waitForURL(/atlas\?d=kestrel/);
log('palette → ', p.url().split('?')[1]);
// language
await p.getByRole('button', { name: 'ES', exact: true }).click();
await p.goto(base + '/planner');

log('ES heading', await p.locator('h1').innerText());
await p.goto(base + '/does-not-exist');
log('404', await p.locator('h1').innerText());
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no console errors');
await b.close();
