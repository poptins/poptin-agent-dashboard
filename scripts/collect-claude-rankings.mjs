import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { dayAt, directory, getViews, verifiedResult } from './claude-rankings.mjs';

const views = getViews();
const terms = [...new Set(views.flatMap(view => view.keywords))];
const day = dayAt();
const observations = Object.fromEntries(views.map(view => [view.id, Object.create(null)]));
const browser = await chromium.launch();
const page = await browser.newPage();
let blocked = false;
let misses = 0;
let measured = 0;
page.on('response', response => {
  if (new URL(response.url()).origin === new URL(directory).origin &&
      [401,403,429].includes(response.status()) &&
      ['document','fetch','xhr'].includes(response.request().resourceType())) blocked = true;
});
try {
  await page.goto(directory,{waitUntil:'domcontentloaded',timeout:20000});
  if (blocked) throw Error('Claude directory denied access; stopped.');
  const search = page.getByRole('textbox',{name:'Search plugins & connectors'});
  await search.waitFor({timeout:15000});
  if (process.argv.includes('--smoke')) {
    console.log('Verified signed-out directory search control; no searches or writes.');
  } else for (const term of terms) {
    if (blocked) break;
    await search.fill(term,{timeout:5000});
    const deadline = Date.now()+11000;
    let previous = null;
    let result = null;
    while (!blocked && Date.now()<deadline) {
      const snapshot = await page.evaluate(() => {
        const main = document.querySelector('main');
        if (!main) return null;
        const visible = el => !!el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
        const statuses = [...main.querySelectorAll('h1,h2,h3,p,span,div,[role=status]')].filter(el => visible(el) && el.textContent.length < 180).map(el => el.textContent.trim());
        const cards = [...main.querySelectorAll('[class*="group/card"]')].filter(visible);
        const hrefs = cards.map(el => {
          const anchors = [...(el.matches('a[href]')?[el]:[]), ...el.querySelectorAll('a[href]')];
          return anchors.find(a => /^\/(directory\/[^/]+|customize\/plugins\/id\/[^/]+)\/?$/.test(new URL(a.href).pathname))?.href ?? null;
        });
        return {statuses,hrefs};
      });
      const paths = verifiedResult(snapshot,term);
      if (paths !== null && JSON.stringify(paths) === previous) { result = paths; break; }
      previous = paths === null ? null : JSON.stringify(paths);
      await new Promise(resolve => setTimeout(resolve,400));
    }
    if (result === null) {
      if (++misses >= 3) break;
      continue;
    }
    misses = 0;
    measured++;
    for (const view of views) {
      if (!view.keywords.includes(term)) continue;
      const index = result.indexOf(view.path);
      observations[view.id][term] = index < 0 ? 'outside' : index+1;
    }
  }
} finally { await browser.close(); }
if (!process.argv.includes('--smoke')) {
  if (!measured) throw Error('No verified Claude searches; existing ranks unchanged.');
  const found = Object.fromEntries(Object.entries(observations).filter(([, ranks])=>Object.keys(ranks).length));
  writeFileSync('claude-ranking-observations.json',JSON.stringify({day,views:found}));
  console.log('Verified '+measured+'/'+terms.length+' distinct Claude queries.');
  for (const view of views) console.log(view.id+': '+Object.keys(observations[view.id]).length+'/'+view.keywords.length);
  if (measured < terms.length) console.log('::warning::Partial Claude coverage. Unverified searches were not recorded.');
}
