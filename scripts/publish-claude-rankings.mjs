import { readFileSync } from 'node:fs';
import { mergeSnapshot } from './claude-rankings.mjs';

if (process.env.GITHUB_REPOSITORY !== 'poptins/poptin-agent-dashboard' || process.env.GITHUB_REF !== 'refs/heads/main' || !process.env.GH_TOKEN) throw Error('Publication is restricted to the dashboard default branch.');
const batch = JSON.parse(readFileSync('claude-ranking-observations.json','utf8'));
const url = 'https://api.github.com/repos/poptins/poptin-agent-dashboard/contents/rankings-data.js';
const headers = {Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
for (let attempt=0;attempt<3;attempt++) {
  const response = await fetch(url+'?ref=main',{headers});
  if (!response.ok) throw Error('Snapshot read failed: '+response.status);
  const current = await response.json();
  const previous = Buffer.from(current.content,'base64').toString('utf8');
  const next = mergeSnapshot(previous,batch);
  if (next === previous) process.exit(0);
  const put = await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'Record Claude rankings for '+batch.day,branch:'main',sha:current.sha,content:Buffer.from(next).toString('base64')})});
  if (put.ok) process.exit(0);
  if (![409,422].includes(put.status)) throw Error('Snapshot write failed: '+put.status);
}
throw Error('Snapshot changed during publication; no existing data was overwritten.');
