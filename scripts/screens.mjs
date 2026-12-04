// Captures each view at the QA widths and reports horizontal overflow.
// Usage: BASE_URL=http://localhost:5173 node scripts/screens.mjs [outDir]
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:5173';
const out = process.argv[2] ?? '.qa-tmp/widths';
const widths = [1920, 1440, 1280, 768, 390];
const views = [['today', '/'], ['map', '/atlas?d=harbourside'], ['plan', '/planner'], ['centres', '/sites'], ['decisions', '/log']];
const b = await chromium.launch();
for (const lang of ['en', 'es']) {
  for (const w of widths) {
    const p = await b.newPage({ viewport: { width: w, height: w < 500 ? 844 : 1000 } });
    await p.addInitScript((l) => {
      if (sessionStorage.getItem('seeded')) return;
      localStorage.clear();
      localStorage.setItem('isotherm:prefs', JSON.stringify({ state: { lang: l, introSeen: false }, version: 0 }));
      sessionStorage.setItem('seeded', '1');
    }, lang);
    for (const [name, path] of views) {
      await p.goto(base + path, { waitUntil: 'networkidle' });
      if (name === 'plan' && (await p.locator('.loom').count()) === 0) {
        await p.locator('.empty .btn').click();
        await p.locator('.loom__cell').nth(3).click();
        await p.locator('.loom__cell').nth(4).click();
      }
      await p.waitForTimeout(450);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 1) console.log(`overflow ${overflow}px: ${lang} ${w} ${name}`);
      if (lang === 'en' || w === 1440 || w === 390) await p.screenshot({ path: `${out}/${lang}-${w}-${name}.png` });
    }
    await p.close();
  }
}
await b.close();
console.log('done');
