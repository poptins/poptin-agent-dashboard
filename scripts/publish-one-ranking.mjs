import { readFileSync } from 'node:fs';
import { mergeSnapshot } from './ranking-refresh-config.mjs';

const observation=JSON.parse(readFileSync('ranking-observations.json','utf8'));
if (observation.id !== process.env.RANK_VIEW) throw new Error('Observation is for the wrong view');
if (process.env.GITHUB_REPOSITORY !== 'poptins/poptin-agent-dashboard') throw new Error('Unexpected repository');
if (!process.env.GH_TOKEN) throw new Error('Missing workflow write permission');
const url='https://api.github.com/repos/poptins/poptin-agent-dashboard/contents/rankings-data.js';
const headers={Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json',
  'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
for (let attempt=0;attempt<3;attempt++) {
  const get=await fetch(url+'?ref=main',{headers});
  if (!get.ok) throw new Error('Snapshot read failed: '+get.status);
  const current=await get.json();
  const raw=Buffer.from(current.content,'base64').toString('utf8');
  const next=mergeSnapshot(raw,observation);
  if (raw === next) process.exit(0);
  const put=await fetch(url,{method:'PUT',headers,body:JSON.stringify({
    message:'Refresh ranking observations for '+observation.id,branch:'main',
    sha:current.sha,content:Buffer.from(next).toString('base64')
  })});
  if (put.ok) process.exit(0);
  if (put.status!==409 && put.status!==422) throw new Error('Snapshot write failed: '+put.status);
}
throw new Error('Snapshot changed during publication; no existing data was overwritten.');
