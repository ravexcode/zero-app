import React, {useState} from 'react';
import {Image, Pressable, ScrollView, Text, View, useWindowDimensions} from 'react-native';
import {Icon, type IconName} from './icons';
import {c} from './ui';
import {planAtLeast, planName} from './domain';
import type {Account, Project} from './types';

const logo=require('../assets/mark.png');

export type WorkspacePage = 'dashboard'|'projects'|'todo'|'ai'|'settings'|'profile'|'build';
export type ProjectView = 'overview'|'integrants'|'tickets'|'erd'|'kanban'|'calendar'|'flowchart'|'github'|'settings';

type NavItem = {id:string; label:string; icon:IconName; disabled?:boolean; onPress:()=>void; active:boolean};

function NavButton({item, expanded, compact}:{item:NavItem; expanded:boolean; compact:boolean}){
  const labeled=expanded||compact;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={item.label}
    accessibilityState={{selected:item.active, disabled:item.disabled}}
    disabled={item.disabled}
    onPress={item.onPress}
    style={({pressed})=>[{
      minHeight:compact?44:32,
      minWidth:compact?44:32,
      paddingHorizontal:labeled?10:0,
      paddingVertical:compact?6:0,
      borderRadius:6,
      flexDirection:compact?'column':'row',
      alignItems:'center',
      justifyContent:expanded&&!compact?'flex-start':'center',
      gap:compact?2:10,
      opacity:item.disabled?0.4:1,
      backgroundColor:item.active?c.active:pressed?c.hover:'transparent',
      width:compact?undefined:'100%',
    }]}>
    <Icon name={item.icon} color={item.active?c.text:c.faint}/>
    {labeled&&<Text numberOfLines={1} style={{color:item.active?c.text:c.muted,fontSize:compact?10:13}}>{item.label}</Text>}
  </Pressable>;
}

export function Shell({account,page,project,view,onPage,onProjectView,onLogout,children,title,action}:{
  account:Account;
  page:WorkspacePage;
  project:Project|null;
  view:ProjectView;
  onPage:(page:WorkspacePage)=>void;
  onProjectView:(view:ProjectView)=>void;
  onLogout:()=>void;
  children:React.ReactNode;
  title:string;
  action?:React.ReactNode;
}){
  const {width}=useWindowDimensions();
  const desktop=width>=768;
  const [expanded,setExpanded]=useState(false);
  const [menu,setMenu]=useState(false);
  const plan=account.profile.plan;
  const plus=planAtLeast(plan,'plus');

  const workspace: NavItem[] = [
    {id:'dashboard',label:'Dashboard',icon:'dashboard',active:page==='dashboard'&&!project,onPress:()=>onPage('dashboard')},
    {id:'projects',label:'Projects',icon:'projects',active:(page==='projects'||page==='build')&&!project,onPress:()=>onPage('projects')},
  ];
  const personal: NavItem[] = [
    {id:'todo',label:'To Do lists',icon:'todo',active:page==='todo',onPress:()=>onPage('todo')},
    {id:'ai',label:'Ravexzero AI',icon:'ai',active:page==='ai',onPress:()=>onPage('ai')},
  ];
  const projectNav: NavItem[] = project ? [
    {id:'overview',label:'Project dashboard',icon:'overview',active:view==='overview',onPress:()=>onProjectView('overview')},
    {id:'integrants',label:'Integrants',icon:'members',active:view==='integrants',onPress:()=>onProjectView('integrants')},
    {id:'tickets',label:'Issue Tracking',icon:'tickets',active:view==='tickets',onPress:()=>onProjectView('tickets')},
    {id:'erd',label:'Database diagram',icon:'erd',active:view==='erd',disabled:!plus,onPress:()=>onProjectView('erd')},
    {id:'kanban',label:'Kanban board',icon:'kanban',active:view==='kanban',disabled:!plus,onPress:()=>onProjectView('kanban')},
    {id:'calendar',label:'Calendar',icon:'calendar',active:view==='calendar',disabled:!plus,onPress:()=>onProjectView('calendar')},
    {id:'flowchart',label:'Flowchart builder',icon:'flowchart',active:view==='flowchart',onPress:()=>onProjectView('flowchart')},
    {id:'github',label:'GitHub repository',icon:'github',active:view==='github',disabled:!plus,onPress:()=>onProjectView('github')},
    {id:'settings',label:'Project settings',icon:'settings',active:view==='settings',onPress:()=>onProjectView('settings')},
  ] : [];

  const nav=desktop
    ? <ScrollView contentContainerStyle={{gap:2}} style={{flex:1}}>
        {workspace.map(item=><NavButton key={item.id} item={item} expanded={expanded} compact={false}/>)}
        {expanded&&<Text style={{color:c.faint,fontSize:11,fontWeight:'500',paddingHorizontal:8,marginTop:12,marginBottom:4}}>Personal</Text>}
        {personal.map(item=><NavButton key={item.id} item={item} expanded={expanded} compact={false}/>)}
        {project&&expanded&&<Text style={{color:c.faint,fontSize:11,fontWeight:'500',paddingHorizontal:8,marginTop:8,marginBottom:4}}>Project</Text>}
        {projectNav.map(item=><NavButton key={item.id} item={item} expanded={expanded} compact={false}/>)}
      </ScrollView>
    : <View style={{gap:4}}>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>
          {workspace.map(item=><NavButton key={item.id} item={item} expanded={false} compact/>)}
          {personal.map(item=><NavButton key={item.id} item={item} expanded={false} compact/>)}
        </View>
        {project&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>
          {projectNav.map(item=><NavButton key={item.id} item={{...item,label:item.id==='overview'?'Project':item.id==='tickets'?'Issues':item.id==='erd'?'Diagram':item.id==='kanban'?'Kanban':item.id==='flowchart'?'Flow':item.id==='github'?'GitHub':item.id==='settings'?'Settings':item.label}} expanded={false} compact/>)}
        </View>}
      </View>;

  return <View style={{flex:1,flexDirection:desktop?'row':'column',backgroundColor:c.bg}}>
    <View style={{backgroundColor:c.bg,borderBottomWidth:desktop?0:1,borderColor:c.line,paddingVertical:desktop?12:6,paddingHorizontal:desktop?8:8,width:desktop?(expanded?272:56):'100%',gap:8}}>
      <View style={{flexDirection:desktop&&!expanded?'column':'row',alignItems:'center',justifyContent:'space-between',gap:4}}>
        <Pressable accessibilityRole="button" accessibilityLabel="Ravexzero dashboard" onPress={()=>onPage('dashboard')} style={{minHeight:36,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:8,borderRadius:6}}>
          <Image source={logo} style={{width:20,height:20}}/>
          {desktop&&expanded&&<Text style={{color:c.text,fontSize:14,fontWeight:'600'}}>Ravexzero</Text>}
        </Pressable>
        {desktop&&<Pressable accessibilityRole="button" accessibilityLabel={expanded?'Collapse sidebar':'Expand sidebar'} onPress={()=>setExpanded(v=>!v)} style={{width:32,height:32,alignItems:'center',justifyContent:'center',borderRadius:6}}>
          <Icon name="panel" color={c.faint} size={18}/>
        </Pressable>}
        {!desktop&&<View style={{flex:1}}/>}
        {!desktop&&<Pressable accessibilityRole="button" accessibilityLabel="Account menu" onPress={()=>setMenu(v=>!v)} style={{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'}}>
          <Icon name="user" color={c.muted} size={18}/>
        </Pressable>}
      </View>
      {nav}
      {desktop&&<View style={{gap:6}}>
        <Pressable accessibilityRole="button" accessibilityLabel="Account menu" onPress={()=>setMenu(v=>!v)} style={{minHeight:40,borderRadius:6,paddingHorizontal:expanded?6:0,flexDirection:'row',alignItems:'center',justifyContent:expanded?'flex-start':'center',gap:8,backgroundColor:menu?c.active:'transparent'}}>
          <Icon name="user" color={c.muted} size={18}/>
          {expanded&&<View style={{flex:1}}>
            <Text numberOfLines={1} style={{color:c.text,fontSize:13,fontWeight:'500'}}>{account.profile.display_name||account.user.email}</Text>
            <Text numberOfLines={1} style={{color:c.faint,fontSize:11}}>{account.user.email}</Text>
          </View>}
        </Pressable>
      </View>}
    </View>
    {menu&&<View style={{position:'absolute',zIndex:30,left:desktop?8:undefined,right:desktop?undefined:8,bottom:desktop?56:undefined,top:desktop?undefined:52,width:220,backgroundColor:c.surface,borderWidth:1,borderColor:c.line,borderRadius:8,padding:4}}>
      <Pressable accessibilityRole="menuitem" onPress={()=>{setMenu(false);onPage('settings');}} style={{minHeight:36,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:c.muted,fontSize:13}}>Settings</Text></Pressable>
      <Pressable accessibilityRole="menuitem" onPress={()=>{setMenu(false);onPage('profile');}} style={{minHeight:36,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:c.muted,fontSize:13}}>My profile</Text></Pressable>
      <View style={{height:1,backgroundColor:c.line,marginVertical:4}}/>
      <Pressable accessibilityRole="menuitem" onPress={()=>{setMenu(false);onLogout();}} style={{minHeight:36,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:c.muted,fontSize:13}}>Sign out</Text></Pressable>
    </View>}
    <View style={{flex:1,backgroundColor:c.panel,borderWidth:desktop?1:0,borderColor:c.line,borderRadius:desktop?12:0,margin:desktop?8:0,marginLeft:desktop?0:0,overflow:'hidden'}}>
      <View style={{minHeight:48,paddingHorizontal:16,borderBottomWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:8}}>
        <Text accessibilityRole="header" style={{color:c.text,fontSize:14,fontWeight:'500',flex:1}} numberOfLines={1}>{title}</Text>
        {desktop&&<Text style={{color:c.muted,fontSize:12,borderWidth:1,borderColor:c.line,borderRadius:6,paddingHorizontal:8,paddingVertical:4}}>{planName(plan)} plan</Text>}
        {action}
      </View>
      <View style={{flex:1}}>{children}</View>
    </View>
  </View>;
}
