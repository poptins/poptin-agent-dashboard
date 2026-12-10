import { readFileSync } from 'node:fs';
export const prefix = 'window.poptinDirectoryRankings = ';
export const directory = 'https://claude.ai/directory';
const ids = ['claude-poptin-directory', 'claude-poptin-marketplace', 'claude-chatway-connector', 'claude-chatway-plugin'];
const source = readFileSync(new URL('../rankings.js', import.meta.url), 'utf8');
function words(name) {
  const match = source.match(new RegExp('^  const ' + name + ' = (\\[.*\\]);$', 'm'));
  if (!match) throw new Error('Missing dashboard keyword list: ' + name);
  return JSON.parse(match[1]);
}
export function getViews() {
  const poptin = [...words('poptinPluginImportant'), ...words('poptinAdditional')];
  const chatway = words('chatwayKeywords');
  const keywordSets = [poptin, poptin, chatway, chatway];
  return ids.map((id, i) => {
    const block = source.split(/\n    \{/).find(row => row.includes('id: "' + id + '",'));
    const listing = new URL(block?.match(/listing: "(https:[^"]+)"/)?.[1]);
    if (listing.origin !== 'https://claude.ai') throw new Error('Unexpected Claude listing origin');
    const keywords = [...new Set(keywordSets[i])];
    if (keywords.some(t => /^(customer reactivation emails|email subscriber management|(?:transactional|transcational) email)$/i.test(t))) throw new Error('Unexpected retired search term');
    return {id, path:decodeURIComponent(listing.pathname), keywords};
  });
}
export const dayAt = (time = new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem', dateStyle:'short'}).format(time);
const clean = t => t.trim().replace(/\s+/g,' ').toLowerCase();
export function verifiedResult(state, term) {
  if (!state || !Array.isArray(state.hrefs)) return null;
  const match = state.statuses.map(s => s.trim().match(/^(?:showing\s+)?([\d,]+|no)\s+(?:search\s+)?results?\s+(?:matching|for)\s+(.+)$/i)).find(m => m && clean(m[2].replace(/^[“"'‘]|[”"'’]$/g,'')) === clean(term));
  if (!match) return null;
  const total = match[1].toLowerCase() === 'no' ? 0 : Number(match[1].replace(/,/g,''));
  if (!Number.isSafeInteger(total) || state.hrefs.length !== Math.min(total, 50)) return null;
  try {
    const paths = state.hrefs.map(href => {
      const url = new URL(href);
      if (url.origin !== 'https://claude.ai' || !/^\/(directory\/[^/]+|customize\/plugins\/id\/[^/]+)\/?$/.test(url.pathname)) throw Error('Unexpected card');
      return decodeURIComponent(url.pathname).replace(/\/$/,'');
    });
    if (new Set(paths).size !== paths.length) return null;
    return paths;
  } catch { return null; }
}
export function classifyRank(paths, targetPath) {
  if (paths === null) return undefined;
  const index = paths.indexOf(targetPath);
  return index >= 0 ? index + 1 : paths.length === 50 ? 'outside' : 'absent';
}
export function readSnapshot(raw) {
  const start = raw.indexOf(prefix);
  if (start < 0 || !/^(?:\/\/[^\n]*\n|\s)*$/.test(raw.slice(0,start)) || !raw.trimEnd().endsWith(';')) throw Error('Unexpected snapshot format');
  return JSON.parse(raw.trimEnd().slice(start+prefix.length,-1));
}
export function mergeSnapshot(raw, batch, day = dayAt()) {
  const data = readSnapshot(raw);
  const start = raw.indexOf(prefix);
  if (batch.day !== day || !batch.views || !Object.keys(batch.views).length) throw Error('Invalid snapshot date or empty results');
  const allowed = new Map(getViews().map(view => [view.id,view]));
  for (const [key, ranks] of Object.entries(batch.views)) {
    const view = allowed.get(key);
    if (!view || !data[key] || !Object.entries(ranks).length) throw Error('Unexpected snapshot view');
    for (const [term,rank] of Object.entries(ranks)) {
      if (!view.keywords.includes(term) || !(rank === 'outside' || rank === 'absent' || Number.isInteger(rank) && rank >= 1 && rank <= 50)) throw Error('Unexpected rank');
    }
    data[key][day] = {...data[key][day], ...ranks};
  }
  return raw.slice(0,start)+prefix+JSON.stringify(data,null,2)+';\n';
}
