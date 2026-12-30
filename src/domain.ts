import type {Board,Lane} from './types';

const PLAN_RANK: Record<string,number> = {free:0,plus:1,pro:2,ultra:3};

export function planId(plan:unknown): 'free'|'plus'|'pro'|'ultra' {
  const value=String(plan||'free').replaceAll('"','').trim().toLowerCase();
  if(value==='max'||value==='enterprise') return 'pro';
  return value==='plus'||value==='pro'||value==='ultra'?value:'free';
}

export function planAtLeast(plan:unknown, required:'free'|'plus'|'pro'|'ultra') {
  return (PLAN_RANK[planId(plan)]??0) >= (PLAN_RANK[required]??0);
}

export function planName(plan:unknown) {
  const id=planId(plan);
  return id==='free'?'Free':id.charAt(0).toUpperCase()+id.slice(1);
}

/** A 401 is a session problem only when the server is talking about the token. */
export function sessionRejected(message:string) {
  const text=message.toLowerCase();
  return text.includes('authorization token') || text.includes('access token') || text.includes('jwt') || text.includes('user not found') || text.includes('session expired');
}

export function safeExternalUrl(value:string):string|null {
  try {
    const url=new URL(value);
    if(url.protocol!=='https:') return null;
    const host=url.hostname.toLowerCase();
    if(host==='github.com'||host.endsWith('.github.com')||host==='zero.ravexcode.com'||host==='slack.com'||host.endsWith('.slack.com')) return url.href;
    return null;
  } catch { return null; }
}
export function moveCard(board:Board,from:Lane,to:Lane,id:string):Board {
 if(from===to)return board;
 const card=board[from].find(c=>c.id===id);
 if(!card)return board;
 return {...board,[from]:board[from].filter(c=>c.id!==id),[to]:[...board[to],card]};
}
export function dateIsValid(value:string):boolean{
 return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
}
export function apiUrl(origin:string,path:string):string{
 if(!path.startsWith('/api/')||path.includes('\\')||path.startsWith('//'))throw Error('Invalid API path');
 const url=new URL(path,origin);
 if(url.origin!==origin||!url.pathname.startsWith('/api/'))throw Error('Invalid API path');
 return url.href;
}
