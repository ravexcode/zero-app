import React, {useState} from 'react';
import {Image, Pressable, ScrollView, Text, View, useWindowDimensions} from 'react-native';
import {Icon, type IconName} from './icons';
import {c} from './ui';
import {planAtLeast, planId, planName} from './domain';
import type {Account, Project} from './types';

const logo=require('../assets/mark.png');

export type WorkspacePage = 'dashboard'|'projects'|'todo'|'ai'|'settings'|'profile'|'build';
export type ProjectView = 'overview'|'integrants'|'tickets'|'erd'|'kanban'|'calendar'|'flowchart'|'github'|'settings';

type NavItem = {id:string; label:string; icon:IconName; disabled?:boolean; onPress:()=>void; active:boolean};

function NavButton({item, expanded, iconOnly}:{item:NavItem; expanded:boolean; iconOnly:boolean}){
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={item.label}
    accessibilityState={{selected:item.active, disabled:item.disabled}}
    disabled={item.disabled}
    onPress={item.onPress}
    style={({pressed})=>[{
      height:iconOnly?36:32,
      width:iconOnly?36:expanded?'100%':32,
      paddingHorizontal:expanded&&!iconOnly?8:0,
      borderRadius:6,
      flexDirection:'row',
      alignItems:'center',
      justifyContent:expanded&&!iconOnly?'flex-start':'center',
      gap:10,
      opacity:item.disabled?0.4:1,
      backgroundColor:item.active?c.active:pressed?'#111111':'transparent',
      alignSelf:expanded&&!iconOnly?'stretch':'center',
    }]}>
    <Icon name={item.icon} color={item.active?c.text:c.faint} size={16}/>
    {expanded&&!iconOnly&&<Text numberOfLines={1} style={{color:item.active?c.text:c.muted,fontSize:13,flex:1}}>{item.label}</Text>}
  </Pressable>;
}

export function Shell({account,page,project,view,onPage,onProjectView,onLogout,children,title,action,header=true}:{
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
  header?:boolean;
}){
  const {width}=useWindowDimensions();
  const desktop=width>=768;
  const [expanded,setExpanded]=useState(false);
  const [menu,setMenu]=useState(false);
  const plan=account.profile.plan;
  const plus=planAtLeast(plan,'plus');
  const upgrade=planId(plan)==='ultra'?null:planId(plan)==='pro'?'Ultra':planId(plan)==='plus'?'Pro':'Plus';

  const workspace: NavItem[] = [
    {id:'dashboard',label:'Dashboard',icon:'dashboard',active:page==='dashboard'&&!project,onPress:()=>onPage('dashboard')},
    {id:'projects',label:'Projects',icon:'projects',active:(page==='projects'||page==='build')&&!project,onPress:()=>onPage('projects')},
  ];
  const personal: NavItem[] = [
    {id:'todo',label:'To Do lists',icon:'todo',active:page==='todo'&&!project,onPress:()=>onPage('todo')},
    {id:'ai',label:'Ravexzero AI',icon:'ai',active:page==='ai'&&!project,onPress:()=>onPage('ai')},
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

  const items=[...workspace,...personal,...projectNav];

  return <View style={{flex:1,flexDirection:desktop?'row':'column',backgroundColor:c.bg}}>
    <View style={{backgroundColor:c.bg,borderBottomWidth:desktop?0:1,borderColor:c.line,paddingVertical:desktop?12:8,paddingHorizontal:8,width:desktop?(expanded?216:56):'100%',gap:desktop?8:0}}>
      <View style={{flexDirection:desktop&&!expanded?'column':'row',alignItems:'center',gap:4}}>
        <Pressable accessibilityRole="button" accessibilityLabel="Ravexzero dashboard" onPress={()=>onPage('dashboard')} style={{minHeight:36,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:8,borderRadius:6}}>
          <Image source={logo} style={{width:20,height:20}}/>
          {desktop&&expanded&&<Text style={{color:c.text,fontSize:14,fontWeight:'600'}}>Ravexzero</Text>}
        </Pressable>
        {desktop&&<Pressable accessibilityRole="button" accessibilityLabel={expanded?'Collapse sidebar':'Expand sidebar'} onPress={()=>setExpanded(value=>!value)} style={{width:32,height:32,alignItems:'center',justifyContent:'center',borderRadius:6,alignSelf:expanded?'auto':'center'}}>
          <Icon name="panel" color={c.faint} size={16}/>
        </Pressable>}
        {!desktop&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{alignItems:'center',gap:2,paddingRight:8}} style={{flex:1}}>
          {items.map(item=><NavButton key={item.id} item={item} expanded={false} iconOnly/>)}
        </ScrollView>}
        {!desktop&&<Pressable accessibilityRole="button" accessibilityLabel="Account menu" onPress={()=>setMenu(value=>!value)} style={{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'}}>
          <Icon name="user" color={c.muted} size={18}/>
        </Pressable>}
      </View>
      {desktop&&<ScrollView contentContainerStyle={{gap:2,alignItems:expanded?'stretch':'center'}} style={{flex:1}}>
        {workspace.map(item=><NavButton key={item.id} item={item} expanded={expanded} iconOnly={false}/>)}
        {expanded?<Text style={{color:c.faint,fontSize:11,fontWeight:'500',paddingHorizontal:8,marginTop:14,marginBottom:4}}>Personal</Text>:<View style={{height:1,width:24,backgroundColor:c.line,alignSelf:'center',marginVertical:8}}/>}
        {personal.map(item=><NavButton key={item.id} item={item} expanded={expanded} iconOnly={false}/>)}
        {project&&(expanded?<Text style={{color:c.faint,fontSize:11,fontWeight:'500',paddingHorizontal:8,marginTop:14,marginBottom:4}}>Project</Text>:<View style={{height:1,width:24,backgroundColor:c.line,alignSelf:'center',marginVertical:8}}/>)}
        {projectNav.map(item=><NavButton key={item.id} item={item} expanded={expanded} iconOnly={false}/>)}
      </ScrollView>}
      {desktop&&<View style={{gap:8}}>
        {upgrade&&expanded&&<Pressable accessibilityRole="button" accessibilityLabel={`Upgrade to ${upgrade}`} onPress={()=>onPage('settings')} style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:8,padding:12,gap:4}}>
          <Text style={{color:c.text,fontSize:13,fontWeight:'500'}}>Upgrade to {upgrade}</Text>
          <Text style={{color:c.faint,fontSize:11,lineHeight:16}}>{upgrade==='Plus'?'Kanban, calendar, GitHub, MCP and included AI models.':upgrade==='Pro'?'Unlimited projects and members, Slack and higher AI limits.':'Frontier AI models, the highest limits and early access.'}</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel="Account menu" onPress={()=>setMenu(value=>!value)} style={{minHeight:40,borderRadius:6,paddingHorizontal:expanded?6:0,flexDirection:'row',alignItems:'center',justifyContent:expanded?'flex-start':'center',gap:8,backgroundColor:menu?c.active:'transparent'}}>
          <View style={{width:24,height:24,borderRadius:12,borderWidth:1,borderColor:c.line,alignItems:'center',justifyContent:'center'}}>
            <Text style={{color:c.text,fontSize:11}}>{(account.profile.display_name||account.user.email||'?').slice(0,1).toUpperCase()}</Text>
          </View>
          {expanded&&<View style={{flex:1}}>
            <Text numberOfLines={1} style={{color:c.text,fontSize:13,fontWeight:'500'}}>{account.profile.display_name||account.user.email}</Text>
            <Text numberOfLines={1} style={{color:c.faint,fontSize:11}}>{account.user.email}</Text>
          </View>}
        </Pressable>
      </View>}
    </View>
    {menu&&<View style={{position:'absolute',zIndex:30,left:desktop?8:undefined,right:desktop?undefined:8,bottom:desktop?56:undefined,top:desktop?undefined:52,width:208,backgroundColor:c.surface,borderWidth:1,borderColor:c.line,borderRadius:8,padding:4}}>
      <Pressable accessibilityRole="menuitem" onPress={()=>{setMenu(false);onPage('settings');}} style={{minHeight:36,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:c.muted,fontSize:13}}>Settings</Text></Pressable>
      <Pressable accessibilityRole="menuitem" onPress={()=>{setMenu(false);onPage('profile');}} style={{minHeight:36,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:c.muted,fontSize:13}}>My profile</Text></Pressable>
      <View style={{height:1,backgroundColor:c.line,marginVertical:4}}/>
      <Pressable accessibilityRole="menuitem" onPress={()=>{setMenu(false);onLogout();}} style={{minHeight:36,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:c.muted,fontSize:13}}>Sign out</Text></Pressable>
    </View>}
    <View style={{flex:1,backgroundColor:c.panel,borderWidth:desktop?1:0,borderColor:c.line,borderRadius:desktop?12:0,margin:desktop?8:0,marginLeft:0,overflow:'hidden'}}>
      {header&&<View style={{minHeight:48,paddingHorizontal:16,borderBottomWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:8}}>
        <Text accessibilityRole="header" style={{color:c.text,fontSize:14,fontWeight:'500',flex:1}} numberOfLines={1}>{title}{page==='projects'&&!project?<Text style={{color:c.faint}}>  {(account.teams||[]).length}</Text>:null}</Text>
        {desktop&&page==='dashboard'&&!project&&<Text style={{color:c.muted,fontSize:12,borderWidth:1,borderColor:c.line,borderRadius:6,paddingHorizontal:8,paddingVertical:4}}>{planName(plan)} plan</Text>}
        {action}
      </View>}
      <View style={{flex:1}}>{children}</View>
    </View>
  </View>;
}
