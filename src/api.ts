import { Platform } from 'react-native';
import {apiUrl,sessionRejected} from './domain';
import * as SecureStore from 'expo-secure-store';
export const ORIGIN = 'https://zero.ravexcode.com';
export type Tokens = {token:string;refresh_token?:string};
type Request = {path:string;method:string;token?:string;body?:unknown};
type Result = {status:number;data:unknown};
type Desktop = {request:(req:Request)=>Promise<Result>;load:()=>Promise<string|null>;save:(data:string|null)=>Promise<void>;open?:(url:string)=>Promise<void>};
declare global { interface Window { zeroDesktop?: Desktop } }
const bridge = () => typeof window !== 'undefined' ? window.zeroDesktop : undefined;
const STORE = 'zero.session.v1';
export async function loadSession():Promise<Tokens|null> {
  try {
    const desktop=bridge();
    const raw=desktop ? await desktop.load() : Platform.OS==='web' ? null : await SecureStore.getItemAsync(STORE);
    if (!raw) return null;
    const parsed=JSON.parse(raw) as Tokens;
    return typeof parsed.token==='string' ? parsed : null;
  } catch { return null; }
}
export async function saveSession(value:Tokens|null) {
  const desktop=bridge();
  if(desktop) { await desktop.save(value?JSON.stringify(value):null); return; }
  if(Platform.OS==='web') return;
  if(value) await SecureStore.setItemAsync(STORE,JSON.stringify(value));
  else await SecureStore.deleteItemAsync(STORE);
}
export class ApiError extends Error {
  constructor(public status:number,message:string) {super(message);}
}
export async function transport(req:Request):Promise<Result> {
  if(!req.path.startsWith('/api/') || req.path.includes('\\') || req.path.startsWith('//')) throw new Error('Invalid API path');
  const desktop=bridge();
  if(desktop) return desktop.request(req);
  const response=await fetch(apiUrl(ORIGIN,req.path),{method:req.method,headers:{'Content-Type':'application/json',...(req.token?{Authorization:req.token}:{})},body:req.body===undefined?undefined:JSON.stringify(req.body),redirect:'error'});
  return {status:response.status,data:await response.json().catch(()=>({message:'Invalid server response'}))};
}
function message(data:unknown):string {
  if(typeof data==='object' && data!==null && 'message' in data && typeof data.message==='string') return data.message;
  return 'Request failed';
}
export class Api {
  private refreshing:Promise<Tokens|null>|null=null;
  private tokens:Tokens|null=null;
  constructor(private onSession:(tokens:Tokens|null)=>void) {}
  async setSession(tokens:Tokens|null) {
    this.tokens=tokens; this.onSession(tokens);
    await saveSession(tokens);
  }
  async restore() { const value=await loadSession(); this.tokens=value; return value; }
  async auth(path:string,body:unknown) {
    const result=await this.request<Tokens & {needs_confirmation?:boolean;message:string}>(path,'POST',body,false);
    if(result.token) await this.setSession({token:result.token,refresh_token:result.refresh_token});
    return result;
  }
  private refresh(old:Tokens) {
    if(!this.refreshing) this.refreshing=(async()=>{
      if(!old.refresh_token) return null;
      const result=await transport({path:'/api/auth/refresh',method:'POST',body:{refresh_token:old.refresh_token}});
      if(result.status>=400) return null;
      const next=result.data as Tokens;
      if(!next.token || this.tokens!==old) return null;
      await this.setSession(next); return next;
    })().finally(()=>{this.refreshing=null;});
    return this.refreshing;
  }
  async request<T>(path:string,method='GET',body?:unknown,authenticated=true):Promise<T> {
    const old=authenticated?this.tokens:null;
    let result=await transport({path,method,body,token:old?.token});
    if(result.status===401 && old && this.tokens) {
      const next=this.tokens!==old?this.tokens:await this.refresh(old);
      if(next) result=await transport({path,method,body,token:next.token});
      else if(sessionRejected(message(result.data))) { await this.setSession(null); throw new ApiError(401,'Your session expired. Sign in again.'); }
    }
    if(result.status<200 || result.status>=300) throw new ApiError(result.status,message(result.data));
    return result.data as T;
  }
}
