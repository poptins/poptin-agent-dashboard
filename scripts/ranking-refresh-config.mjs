import { readFileSync } from 'node:fs';
export const prefix = 'window.poptinDirectoryRankings = ';
const source = readFileSync(new URL('../rankings.js', import.meta.url), 'utf8');
function array(name) {
  const match = source.match(new RegExp('^  const ' + name + ' = (\\[.*\\]);$', 'm'));
  if (!match) throw new Error('Cannot read dashboard keyword list: ' + name);
  return JSON.parse(match[1]);
}
export function getView(id) {
  const blocks = source.split(/\n    \{/);
  const row = blocks.find(block => block.includes('id: "' + id + '",'));
  const allowed = ['claude-poptin-directory','chatgpt-poptin','claude-poptin-marketplace','claude-chatway-connector','claude-chatway-plugin','chatgpt-chatway'];
  if (!allowed.includes(id) || !row) throw new Error('Unknown Rankings view');
  const path = decodeURIComponent(new URL(row.match(/listing: "(https:[^"]+)"/)[1]).pathname);
  const base = id.startsWith('claude-') ? 'https://claude.ai/directory' : 'https://chatgpt.com/plugins';
  const words = id.includes('chatway') ? array('chatwayKeywords') : array('publicSearchKeywords');
  const extra = id === 'claude-poptin-marketplace' ? ['mcp','marketing','forms','analytics'] : [];
  return { id, path, base, keywords: [...new Set([...words, ...extra])] };
}
export function dayAt(timestamp) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone:'Asia/Jerusalem', year:'numeric', month:'2-digit', day:'2-digit'
  }).formatToParts(timestamp).map(p => [p.type,p.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}
export function mergeSnapshot(raw, observation) {
  const start = raw.indexOf(prefix);
  if (start < 0 || !/^(?:\/\/[^\n]*\n|\s)*$/.test(raw.slice(0,start)) || !raw.trimEnd().endsWith(';')) throw new Error('Unexpected snapshot format');
  const state = JSON.parse(raw.trimEnd().slice(start+prefix.length,-1));
  const view = getView(observation.id);
  if (!state[view.id] || !/^\d{4}-\d{2}-\d{2}$/.test(observation.day)) throw new Error('Unexpected snapshot target');
  const ranks = Object.entries(observation.ranks);
  if (!ranks.length || ranks.some(([q,n])=>!view.keywords.includes(q) || !((Number.isInteger(n) && n >= 1 && n <= 50) || n === 'outside' || n === 'absent'))) throw new Error('Invalid observations');
  state[view.id][observation.day] = { ...state[view.id][observation.day], ...observation.ranks };
  return raw.slice(0,start) + prefix + JSON.stringify(state,null,2) + ';\n';
}
