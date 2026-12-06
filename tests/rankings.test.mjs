import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
function run({ saved, at = '2026-12-04T22:30:00Z', hash = '#rankings' } = {}) {
  const dom = new JSDOM(source('dashboard.html'), {
    url: 'https://dashboard.example/dashboard.html' + hash,
    runScripts: 'outside-only',
  });
  const w = dom.window;
  const d = w.document;
  const DateImpl = w.Date;
  w.Date = class extends DateImpl {
    constructor(...args) { super(...(args.length ? args : [at])); }
  };
  const id = name => d.getElementById(name);
  const store = 'poptin-connector-rankings-v1';
  if (saved) w.localStorage.setItem(store, saved);
  id('calendarViewButton').onclick = () => {
    id('calendarView').hidden = !id('calendarView').hidden;
    id('operationsView').hidden = !id('calendarView').hidden;
    id('calendarViewButton').setAttribute('aria-pressed', String(!id('calendarView').hidden));
  };
  w.eval(source('rankings-data.js'));
  // Daily production updates must not change the test clock's fixture.
  const published = w.poptinDirectoryRankings;
  w.poptinDirectoryRankings = {
    'claude-poptin-directory': { '2026-12-04': published['claude-poptin-directory']['2026-12-04'] },
    'chatgpt-poptin': { '2026-12-04': published['chatgpt-poptin']['2026-12-04'] },
    'claude-poptin-marketplace': { '2026-12-05': { Poptin: 1 } },
    'claude-chatway-connector': { '2026-12-05': { Chatway: 2 } },
    'claude-chatway-plugin': { '2026-12-05': { Chatway: 1 } },
    'chatgpt-chatway': { '2026-12-05': { Chatway: 1 } },
  };
  w.eval(source('rankings.js'));
  return { w, d, id, store };
}
test('new marketplace listings use exact identities and independent search observations', () => {
  const { w, d, id } = run();
  const select = (key) => {
    id('rankingsConnector').value = key;
    id('rankingsConnector').dispatchEvent(new w.Event('change'));
    return Object.fromEntries([...d.querySelectorAll('#rankingsRows tr, #rankingsAdditionalRows tr')].map(r =>
      [r.firstElementChild.textContent, r.lastElementChild.textContent]));
  };
  try {
    const pop = select('claude-poptin-marketplace');
    assert.equal(Object.keys(pop).length, 45);
    assert.equal(pop.Poptin, '#1');
    for (const keyword of ['mcp', 'marketing', 'forms', 'analytics']) assert.equal(pop[keyword], '—');
    assert.match(id('rankingsListing').href, /938c8ed8-700b-4e9a-ba09-49d3d87e8d85/);
    assert.equal(id('rankingsDate').value, '2026-12-05');
    assert.equal(d.querySelectorAll('#rankingsDays th').length, 8);
    assert.equal(d.querySelectorAll('[data-status=before]').length, 270);
    const connector = select('claude-chatway-connector');
    assert.equal(id('rankingsListing').pathname, '/directory/chatway');
    assert.equal(connector.Chatway, '#2');
    const plugin = select('claude-chatway-plugin');
    assert.match(id('rankingsListing').href, /a599e763-ae43-45bd-8fae-99710ec182dc/);
    assert.equal(plugin.Chatway, '#1');
    const chatgpt = select('chatgpt-chatway');
    assert.match(id('rankingsListing').href, /plugin_asdk_app_6ac4cc03229c8191a4ee6465d9c514f8/);
    assert.equal(chatgpt.Chatway, '#1');
    assert.equal(Object.keys(plugin).length, 85);
    assert.equal(Object.keys(chatgpt).length, 85);
    assert.equal(chatgpt.Moose, '—');
    assert.equal(plugin['knowledge base'], '—');
  } finally { w.close(); }
});
test('observed positions and an explicitly checked absence are distinct and persist locally', () => {
  const { w, d, id, store } = run();
  let saved;
  try {
    id('rankingsPosition').value = '8';
    id('rankingsForm').dispatchEvent(new w.Event('submit', { cancelable: true }));
    id('rankingsKeyword').value = 'email';
    id('rankingsPosition').value = 'outside';
    id('rankingsForm').dispatchEvent(new w.Event('submit', { cancelable: true }));
    assert.equal(d.querySelectorAll('#rankingsRows tr')[0].lastElementChild.textContent, '#8');
    assert.equal(d.querySelector('[data-status=outside]').getAttribute('aria-label'), 'Not in first 50');
    assert.match(id('rankingsCoverage').textContent, /^2 of 41/);
    saved = w.localStorage.getItem(store);
    id('rankingsDate').value = '2026-12-03';
    id('rankingsForm').dispatchEvent(new w.Event('submit', { cancelable: true }));
    assert.equal(w.localStorage.getItem(store), saved);
  } finally { w.close(); }
  const copy = run({ saved });
  try {
    assert.match(copy.id('rankingsCoverage').textContent, /^2 of 41/);
  } finally { copy.w.close(); }
});
test('operations, calendar and rankings remain mutually exclusive', () => {
  const { w, d, id } = run({ hash: '' });
  try {
    const states = () => ['operationsView', 'calendarView', 'rankingsView'].map(x => id(x).hidden);
    assert.deepEqual(states(), [false, true, true]);
    id('calendarViewButton').click();
    assert.deepEqual(states(), [true, false, true]);
    id('rankingsViewButton').click();
    assert.deepEqual(states(), [true, true, false]);
    id('calendarViewButton').click();
    assert.deepEqual(states(), [true, false, true]);
    id('rankingsViewButton').click();
    d.querySelector('.product-tabs button').click();
    assert.deepEqual(states(), [false, true, true]);
  } finally { w.close(); }
});

test('public directory snapshot is shared and blank dates are not inferred', () => {
  const { w, d, id } = run({ at: '2026-12-04T13:12:00Z' });
  try {
    assert.equal(id('rankingsListing').href, 'https://claude.ai/directory/poptin-email-marketing-pop-ups');
    const data = Object.fromEntries([...d.querySelectorAll('#rankingsRows tr, #rankingsAdditionalRows tr')].map(r => [r.firstElementChild.textContent, r.lastElementChild.textContent]));
    assert.equal(data.popups, '#8');
    assert.equal(data['pop ups'], '#2');
    assert.equal(data['email marketing'], '50+');
    assert.equal(data['exit intent'], '#1');
    assert.equal(Object.hasOwn(data, 'customer reactivation emails'), false);
    assert.equal(Object.hasOwn(data, 'email subscriber management'), false);
    assert.equal(data['lead generation'], '#29');
    assert.equal(data['welcome email'], '#14');
    assert.equal(Object.keys(data).length, 41);
    assert.equal(Object.hasOwn(data, 'Klaviyo'), false);
    assert.match(id('rankingsCoverage').textContent, /^41 of 41/);
  } finally { w.close(); }
});

test('sorting uses the latest measured day and keeps unranked and unmeasured rows last', () => {
  const day = '2026-12-05';
  const saved = JSON.stringify({
    ['claude-poptin-directory:' + day + ':pop ups']: 2,
    ['claude-poptin-directory:' + day + ':newsletter']: 36,
    ['claude-poptin-directory:' + day + ':email']: 'outside',
  });
  const { w, d, id } = run({ saved, at: '2026-12-06T14:00:00Z' });
  try {
    const get = () => [...d.querySelectorAll('#rankingsRows th')].map(x => x.textContent);
    const set = value => {
      id('rankingsSort').value = value;
      id('rankingsSort').dispatchEvent(new w.Event('change'));
    };
    const original = get();
    set('best');
    assert.deepEqual(get().slice(0, 4), ['pop ups', 'newsletter', 'email', 'pop up']);
    assert.equal(d.querySelector('th[aria-sort=ascending]').title, day);
    set('worst');
    assert.deepEqual(get().slice(0, 4), ['newsletter', 'pop ups', 'email', 'pop up']);
    assert.equal(d.querySelector('th[aria-sort=descending]').title, day);
    set('original');
    assert.deepEqual(get(), original);
    assert.equal(d.querySelector('th[aria-sort]'), null);
  } finally { w.close(); }
});

test('original and additional terms stay in separate sorted tables', () => {
  const { w, d, id } = run({ at: '2026-12-04T13:12:00Z' });
  try {
    const keywords = node => [...node.querySelectorAll('th')].map(x => x.textContent);
    const original = id('rankingsRows');
    const additional = id('rankingsAdditionalRows');
    assert.equal(keywords(original).length, 16);
    assert.equal(keywords(additional).length, 25);
    assert.equal(id('rankingsAdditional').hidden, false);
    id('rankingsSort').value = 'best';
    id('rankingsSort').dispatchEvent(new w.Event('change'));
    assert.equal(keywords(original)[0], 'exit intent');
    assert.equal(keywords(additional)[0], 'exit intent popup');
    assert.ok(!keywords(original).includes('customer reactivation emails'));
    assert.equal(d.querySelectorAll('th[aria-sort=ascending]').length, 2);
    id('rankingsConnector').value = 'claude-poptin-marketplace';
    id('rankingsConnector').dispatchEvent(new w.Event('change'));
    assert.equal(id('rankingsAdditional').hidden, false);
    assert.equal(keywords(original).length, 16);
    assert.equal(keywords(additional).length, 29);
  } finally { w.close(); }
});

test('refresh restores Rankings only when it was the selected view', () => {
  const { w, d, id } = run({ hash: '?product=poptin' });
  try {
    id('rankingsViewButton').click();
    assert.equal(w.location.hash, '#rankings');
    assert.equal(w.location.search, '?product=poptin');
    const reload = run({ hash: w.location.hash });
    try { assert.equal(reload.id('rankingsView').hidden, false); }
    finally { reload.w.close(); }
    id('calendarViewButton').click();
    assert.equal(w.location.hash, '');
    assert.equal(id('rankingsView').hidden, true);
    id('rankingsViewButton').click();
    assert.equal(w.location.hash, '#rankings');
    d.querySelector('.product-tabs button').click();
    assert.equal(w.location.hash, '');
    id('rankingsViewButton').click();
    id('rankingsViewButton').click();
    assert.equal(w.location.hash, '');
  } finally { w.close(); }
});

test('ChatGPT and Claude have distinct daily ranks for the same approved terms', () => {
  const { w, d, id } = run({ at: '2026-12-04T13:12:00Z' });
  try {
    const current = () => Object.fromEntries([...d.querySelectorAll('#rankingsRows tr, #rankingsAdditionalRows tr')].map(r => [r.firstElementChild.textContent, r.lastElementChild.textContent]));
    assert.equal(current()['email marketing'], '50+');
    assert.equal(current()['email campaign'], '50+');
    id('rankingsConnector').value = 'chatgpt-poptin';
    id('rankingsConnector').dispatchEvent(new w.Event('change'));
    const data = current();
    assert.equal(Object.keys(data).length, 41);
    assert.equal(data['email marketing'], '#7');
    assert.equal(data['email campaigns'], '#1');
    assert.equal(data['email campaign'], '#1');
    assert.equal(data['spin the wheel'], 'Not found');
    assert.equal(Object.hasOwn(data, 'customer reactivation emails'), false);
    assert.equal(d.querySelectorAll('#rankingsRows tr').length, 16);
    assert.equal(d.querySelectorAll('#rankingsAdditionalRows tr').length, 25);
    assert.match(id('rankingsCoverage').textContent, /^41 of 41/);
  } finally { w.close(); }
});

test('priority tables express buyer intent without dropping terms or moving competitors up when sorted', () => {
  const { w, id } = run();
  const rows = key => Array.from(id(key).querySelectorAll('th'), n => n.textContent);
  const select = (key) => {
    id('rankingsConnector').value = key;
    id('rankingsConnector').dispatchEvent(new w.Event('change'));
  };
  try {
    select('claude-poptin-marketplace');
    assert.ok(rows('rankingsRows').includes('email campaign'));
    assert.ok(rows('rankingsRows').includes('email segmentation'));
    assert.ok(rows('rankingsAdditionalRows').includes('Wix'));
    assert.equal(new Set([...rows('rankingsRows'), ...rows('rankingsAdditionalRows')]).size, 45);
    for (const key of ['claude-chatway-connector', 'claude-chatway-plugin', 'chatgpt-chatway']) {
      w.poptinDirectoryRankings[key]['2026-12-05'].Zendesk = 1;
      select(key);
      id('rankingsSort').value = 'best';
      id('rankingsSort').dispatchEvent(new w.Event('change'));
      assert.ok(rows('rankingsRows').includes('Chatway'));
      assert.ok(rows('rankingsRows').includes('WhatsApp customer support'));
      assert.ok(rows('rankingsAdditionalRows').includes('WhatsApp'));
      assert.equal(rows('rankingsAdditionalRows')[0], 'Zendesk');
      assert.equal(new Set([...rows('rankingsRows'), ...rows('rankingsAdditionalRows')]).size, 85);
      assert.equal(id('rankingsPrimaryCaption').textContent, 'Important keywords (15)');
      assert.equal(id('rankingsAdditionalCaption').textContent, 'Less important keywords (70)');
    }
  } finally { w.close(); }
});

test('Refresh dispatches only the selected view and renders fresh positions without leaving Rankings', async () => {
  const {w,d,id}=run({at:'2026-12-06T09:30:00Z'});
  try {
    id('rankingsConnector').value='claude-chatway-plugin';
    id('rankingsConnector').dispatchEvent(new w.Event('change'));
    w.sessionStorage.setItem('rankingsGithubToken','test-fixture');
    const calls=[];
    w.fetch=async (url,options)=>{
      calls.push([url,options.method??'GET']);
      if (url.endsWith('/dispatches')) {
        const request=JSON.parse(options.body);
        assert.equal(request.inputs.connector,'claude-chatway-plugin');
        w.fixtureName='Ranking claude-chatway-plugin · '+request.inputs.request_id;
        assert.equal(request.ref,'main');
        return {ok:true};
      }
      if (url.includes('/runs?')) return {ok:true,json:async()=>({workflow_runs:[
        {display_title:'Unrelated job',status:'queued'},
        {display_title:w.fixtureName,status:'completed',conclusion:'success',id:9}
      ]})};
      return {ok:true,text:async()=>'// Shared daily snapshots.\nwindow.poptinDirectoryRankings = '+JSON.stringify({
        ...w.poptinDirectoryRankings,
        'claude-chatway-plugin':{'2026-12-05':{Chatway:1},'2026-12-06':{Chatway:2}}
      })+';\n'};
    };
    await w.refreshSelectedRanking();
    assert.equal(calls.length,3);
    assert.match(id('rankingsRefreshStatus').textContent,/finished for Chatway Customer Support/);
    assert.equal(id('rankingsConnector').value,'claude-chatway-plugin');
    assert.equal(w.location.hash,'#rankings');
    assert.equal([...d.querySelectorAll('#rankingsRows tr')].find(row=>row.firstElementChild.textContent==='Chatway').lastElementChild.textContent,'#2');
    assert.equal(id('refreshButton').disabled,false);
  } finally { w.close(); }
});
