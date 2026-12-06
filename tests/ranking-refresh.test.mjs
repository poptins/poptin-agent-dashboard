import test from 'node:test';
import assert from 'node:assert/strict';
import { getView, dayAt, mergeSnapshot, prefix } from '../scripts/ranking-refresh-config.mjs';
test('only the six approved targets have fixed, unique query sets',()=>{
  const sizes={'claude-poptin-directory':41,'chatgpt-poptin':41,'claude-poptin-marketplace':45,'claude-chatway-connector':85,'claude-chatway-plugin':85,'chatgpt-chatway':85};
  assert.equal(new Set(Object.keys(sizes).map(id=>getView(id).path)).size,6);
  for(const [id,n] of Object.entries(sizes)) assert.equal(getView(id).keywords.length,n);
  assert.throws(()=>getView('arbitrary-url'));
});
test('on-demand publication changes the selected view and measured terms only',()=>{
  const original={'chatgpt-poptin':{'2026-12-05':{email:4},'2026-12-06':{email:9,popup:2}},'chatgpt-chatway':{'2026-12-06':{'Chatway':1}}};
  const header='// Shared daily snapshots.\n';
  const text=mergeSnapshot(header+prefix+JSON.stringify(original)+';\n',{id:'chatgpt-poptin',day:'2026-12-06',ranks:{email:7}});
  assert.ok(text.startsWith(header));
  const end=JSON.parse(text.trimEnd().slice(header.length+prefix.length,-1));
  assert.deepEqual(end,{'chatgpt-poptin':{'2026-12-05':{email:4},'2026-12-06':{email:7,popup:2}},'chatgpt-chatway':{'2026-12-06':{'Chatway':1}}});
  assert.throws(()=>mergeSnapshot(text,{id:'chatgpt-poptin',day:'2026-12-06',ranks:{'unapproved query':2}}));
  assert.throws(()=>mergeSnapshot(text,{id:'chatgpt-poptin',day:'2026-12-06',ranks:{email:0}}));
});
test('snapshot date uses Israel midnight',()=>assert.equal(dayAt(new Date('2026-12-06T22:30:00Z')),'2026-12-07'));
