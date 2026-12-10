import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classifyRank, dayAt, getViews, mergeSnapshot, prefix, verifiedResult} from '../scripts/claude-rankings.mjs';

const day = '2026-12-07';
const connector = 'claude-poptin-directory';
const card = index => 'https://claude.ai/directory/demo-'+index+'?from_search=email';
const row = (statuses,hrefs) => ({statuses,hrefs});

test('the four Claude views reuse the dashboard keyword lists and one query for shared terms',()=>{
  const views = getViews();
  assert.deepEqual(views.map(view=>view.keywords.length),[26,26,85,85]);
  assert.equal(new Set(views.flatMap(view=>view.keywords)).size,111);
  assert.deepEqual(views[0].keywords, views[1].keywords);
  assert.match(views[1].path,/@anthropic-plugin-directory$/);
  assert.equal(dayAt(new Date('2026-12-06T22:30:00Z')),day);
});
test('ignores stale, duplicate, truncated, external and malformed results',()=>{
  assert.equal(verifiedResult(row(['2 results matching “popup”'],[card(1),card(2)]),'email'),null);
  assert.equal(verifiedResult(row(['2 results matching “email”'],[card(1)]),'email'),null);
  assert.equal(verifiedResult(row(['2 results matching “email”'],[card(1),card(1)]),'email'),null);
  assert.equal(verifiedResult(row(['1 result matching “email”'],['https://other.example/directory/demo']),'email'),null);
  assert.equal(verifiedResult(row(['1 result matching “email”'],[null]),'email'),null);
});
test('keeps connector and exact plugin in directory order, including cards with no search parameter',()=>{
  const plugin = 'https://claude.ai/customize/plugins/id/sample%40anthropic-plugin-directory';
  assert.deepEqual(verifiedResult(row(['2 results matching “email”'],[plugin,card(1)]),'email'),
    ['/customize/plugins/id/sample@anthropic-plugin-directory','/directory/demo-1']);
  assert.deepEqual(verifiedResult(row(['0 results matching “email”'],[]),'email'),[]);
  assert.equal(verifiedResult(row(['1,000 results matching “email”'],Array.from({length:50},(_,i)=>card(i))),'email').length,50);
});
test('batch preserves verified older ranks, same-day unchecked terms, and all ChatGPT views',()=>{
  const raw = readFileSync(new URL('../rankings-data.js',import.meta.url),'utf8');
  const parse = txt => JSON.parse(txt.trimEnd().slice(txt.indexOf(prefix)+prefix.length,-1));
  const before = parse(raw);
  const batch = {day,views:{[connector]:{'pop up':4},'claude-chatway-plugin':{'Live chat':'outside'}}};
  const next = mergeSnapshot(raw,batch,day);
  const after = parse(next);
  assert.deepEqual(after[connector][day],{...before[connector][day],'pop up':4});
  assert.deepEqual(after[connector]['2026-12-06'],before[connector]['2026-12-06']);
  assert.deepEqual(after['chatgpt-poptin'],before['chatgpt-poptin']);
  assert.deepEqual(after['chatgpt-chatway'],before['chatgpt-chatway']);
  assert.equal(mergeSnapshot(next,batch,day),next);
  assert.throws(()=>mergeSnapshot(raw,{day,views:{[connector]:{'wrong term':2}}},day));
  assert.throws(()=>mergeSnapshot(raw,{day,views:{'chatgpt-poptin':{email:2}}},day));
  assert.throws(()=>mergeSnapshot(raw,batch,'2026-12-08'));
});

test('distinguishes absent from a complete short result, beyond the verified cutoff and not measured',()=>{
  const target = '/directory/poptin-email-marketing-pop-ups';
  assert.equal(classifyRank(null,target),undefined);
  assert.equal(classifyRank([],target),'absent');
  assert.equal(classifyRank(['/directory/other',target],target),2);
  assert.equal(classifyRank(Array.from({length:49},(_,i)=>'/directory/demo-'+i),target),'absent');
  assert.equal(classifyRank(Array.from({length:50},(_,i)=>'/directory/demo-'+i),target),'outside');
  const raw = readFileSync(new URL('../rankings-data.js',import.meta.url),'utf8');
  const output = mergeSnapshot(raw,{day,views:{[connector]:{'email signup form':'absent'}}},day);
  assert.equal(JSON.parse(output.trimEnd().slice(output.indexOf(prefix)+prefix.length,-1))[connector][day]['email signup form'],'absent');
});
