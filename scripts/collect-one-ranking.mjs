import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { dayAt, getView } from './ranking-refresh-config.mjs';

const view = getView(process.env.RANK_VIEW);
const day = dayAt(new Date());
const claude = view.id.startsWith('claude-');
const browser = await chromium.launch();
const page = await browser.newPage();
let blocked = false;
page.on('response', response => {
  if (response.url().startsWith(new URL(view.base).origin + '/') &&
      [403,429].includes(response.status()) &&
      ['document','xhr','fetch'].includes(response.request().resourceType())) blocked = true;
});
const ranks = {};
try {
  await page.goto(view.base, {waitUntil:'domcontentloaded', timeout:20000});
  const search = claude
    ? page.getByRole('textbox', {name:'Search plugins & connectors'})
    : page.getByRole('textbox', {name:'Search plugins'}).or(page.getByRole('searchbox', {name:'Search plugins'})).or(page.getByPlaceholder('Search plugins', {exact:true}));
  await search.waitFor({timeout:15000});
  let consecutiveMisses = 0;
  for (const term of view.keywords) {
    if (blocked) break;
    await search.fill(term, {timeout:5000});
    if (!claude) await search.press('Enter');
    const deadline = Date.now() + 11000;
    let prior = null;
    let measured;
    while (!blocked && Date.now() < deadline) {
      let state = await page.evaluate(({term,claude}) => {
        const norm = t => t.toLowerCase().trim().replace(/\s+/g,' ');
        const main = document.querySelector('main');
        if (!main) return null;
        const visible = el => !!el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
        const no = [...main.querySelectorAll('h1,h2,h3,p,[role=status]')].some(el=>visible(el) && /^no (plugins|connectors|results)(?: found)?[.!]?$/i.test(el.textContent.trim()));
        const asUrl = a => new URL(a.href);
        let urls;
        let total;
        if (claude) {
          const texts=[...main.querySelectorAll('p,[role=status],[aria-live]')].filter(visible).map(el=>el.textContent.trim());
          const matching = texts.map(t=>t.match(/^(?:showing\s+)?(\d+)\s+(?:search\s+)?results?\s+for\s+(.+)$/i)).find(m=>m && norm(m[2].replace(/^[“"'‘]|[”"'’]$/g,''))===norm(term));
          if (!matching) return null;
          total=Number(matching[1]);
          total=Number(match[1]);
          urls=[...main.querySelectorAll('[class*="group/card"]')].filter(visible).map(el=>[...(el.matches('a[href]')?[el]:[]),...el.querySelectorAll('a[href]')].find(a=>/^\/(directory\/[^/]+|customize\/plugins\/id\/[^/]+)$/.test(asUrl(a).pathname))).filter(Boolean).map(asUrl);
        } else {
          if (norm(new URL(location.href).searchParams.get('q') ?? '') !== norm(term)) return null;
          urls=[...main.querySelectorAll('a[href]')].filter(visible).map(asUrl).filter(u=>/^\/plugins\/plugin_[^/]+$/.test(u.pathname));
          if (urls.some(u=>norm(u.searchParams.get('q') ?? '') !== norm(term))) return null;
          if (!urls.length && !no) return null;
        }
        const paths=[...new Set(urls.map(u=>decodeURIComponent(u.pathname)))];
        if (!paths.length && !no && total !== 0) return null;
        return {paths, total, no};
      }, {term,claude});
      if (state && JSON.stringify(state) === prior) {
        const i=state.paths.indexOf(view.path);
        measured=i>=0 && i<50 ? i+1 : state.paths.length>=50 ? 'outside' :
          (state.no || (claude && state.total === state.paths.length)) ? 'absent' : undefined;
        break;
      }
      prior = state ? JSON.stringify(state) : null;
      await new Promise(resolve=>setTimeout(resolve,400));
    }
    if (measured !== undefined) { ranks[term]=measured; consecutiveMisses=0; }
    else if (++consecutiveMisses>=3) break;
  }
} finally { await browser.close(); }
if (!Object.keys(ranks).length) throw new Error('No settled ranking results were verified; snapshot unchanged.');
writeFileSync('ranking-observations.json',JSON.stringify({id:view.id,day,ranks}));
console.log('Verified ' + Object.keys(ranks).length + ' of ' + view.keywords.length + ' searches for ' + view.id);
