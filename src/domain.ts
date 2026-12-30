import type {Board,Lane} from './types';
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
