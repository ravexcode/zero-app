import {Linking, Platform} from 'react-native';
import {safeExternalUrl} from './domain';

type Desktop = {open?:(url:string)=>Promise<void>};

export async function openExternal(value:string) {
  const url=safeExternalUrl(value);
  if(!url) throw new Error('That link cannot be opened.');
  const desktop=typeof window!=='undefined'?(window as Window & {zeroDesktop?:Desktop}).zeroDesktop:undefined;
  if(desktop?.open) { await desktop.open(url); return; }
  if(Platform.OS==='web' && typeof window!=='undefined') { window.open(url,'_blank','noopener,noreferrer'); return; }
  await Linking.openURL(url);
}
