import React from 'react';
import {Pressable,ScrollView,Text,View} from 'react-native';
import type {GraphNode,Edge} from './types';
import {c,styles,Txt} from './ui';
const W=190;
const nodeH=(n:GraphNode)=>Array.isArray(n.data.columns)?Math.max(72,48+n.data.columns.length*24):72;
export function Diagram({nodes,edges,selected,onSelect}:{nodes:GraphNode[];edges:Edge[];selected:string;onSelect:(id:string)=>void}){
 const visible=nodes.filter(n=>!n.parentId);
 if(!visible.length)return <Txt muted>No diagram nodes yet.</Txt>;
 const minX=Math.min(...visible.map(n=>n.position?.x||0)),minY=Math.min(...visible.map(n=>n.position?.y||0));
 const point=(n:GraphNode)=>({x:24+(n.position?.x||0)-minX,y:24+(n.position?.y||0)-minY});
 const width=Math.min(6000,Math.max(350,...visible.map(n=>point(n).x+W+24)));
 const height=Math.min(6000,Math.max(280,...visible.map(n=>point(n).y+nodeH(n)+24)));
 const anchor=(id:string)=>{
 const node=nodes.find(n=>n.id===id);if(!node)return null;const parent=node.parentId?nodes.find(n=>n.id===node.parentId):null;
 const p=point(parent||node);
 return parent?{x:p.x+W/2,y:p.y+(node.position?.y||0)}:{x:p.x+W/2,y:p.y+nodeH(node)/2};
 };
 return <ScrollView horizontal nestedScrollEnabled contentContainerStyle={{minWidth:'100%'}} style={{borderWidth:1,borderColor:c.line,borderRadius:10,backgroundColor:c.bg}}>
 <ScrollView nestedScrollEnabled style={{maxHeight:420}} contentContainerStyle={{width,height}}>
 <View accessibilityLabel="Project diagram" style={{width,height}}>
 {edges.map(e=>{const p=anchor(e.source),q=anchor(e.target);if(!p||!q)return null;const len=Math.hypot(q.x-p.x,q.y-p.y),angle=Math.atan2(q.y-p.y,q.x-p.x);return <View key={e.id} pointerEvents="none" style={{position:'absolute',left:(p.x+q.x-len)/2,top:(p.y+q.y)/2,width:len,height:1,backgroundColor:'#787878',transform:[{rotate:angle+'rad'}]}}/>;})}
 {visible.map(n=>{const p=point(n);return <Pressable key={n.id} accessibilityRole="button" accessibilityState={{selected:selected===n.id}} onPress={()=>onSelect(n.id)} style={{position:'absolute',left:p.x,top:p.y,width:W,minHeight:nodeH(n),backgroundColor:c.surface,borderWidth:1,borderColor:selected===n.id?c.text:'#444',borderRadius:9,padding:10,gap:4}}><Text numberOfLines={2} style={{color:c.text,fontWeight:'600',fontSize:13}}>{String(n.data.tableName||n.data.label||n.id)}</Text>{Array.isArray(n.data.columns)&&n.data.columns.map((col,i)=><Text key={i} numberOfLines={1} style={{color:c.muted,fontSize:12,borderTopWidth:1,borderColor:c.line,paddingTop:4}}>{String(col.name)}  {String(col.type)}</Text>)}</Pressable>;})}
 </View></ScrollView></ScrollView>;
}
