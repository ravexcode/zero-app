import React, {useEffect, useMemo, useState} from 'react';
import {BackHandler, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, useWindowDimensions} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {Api, type Tokens} from './api';
import {Button, Empty, Field, Loading, Notice, StatusDot, Txt, c, styles, useAction} from './ui';
import {type Account, type Project} from './types';
import {ProjectScreen} from './ProjectScreen';
import {Todos, AI, Settings, Profile} from './WorkspaceScreens';
import {ProjectBuilder} from './Extras';
import {Shell, type ProjectView, type WorkspacePage} from './shell';
import {WelcomeGate} from './welcome';
import {Icon} from './icons';
import {openExternal} from './links';

const logo=require('../assets/mark.png');

function useWebChrome(title:string){
  useEffect(()=>{
    if(Platform.OS!=='web'||typeof document==='undefined')return;
    document.title=title;
    document.documentElement.style.colorScheme='dark';
    const id='zero-web-guidelines';
    if(document.getElementById(id))return;
    const style=document.createElement('style');
    style.id=id;
    style.textContent=`
      :focus-visible{outline:2px solid #d4d4d4;outline-offset:2px}
      button,a,input,textarea,[role="button"]{touch-action:manipulation}
      input,textarea{font-size:16px}
      @media (min-width:768px){input,textarea{font-size:14px}}
      @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
    `;
    document.head.appendChild(style);
    const theme=document.querySelector('meta[name="theme-color"]')||document.createElement('meta');
    theme.setAttribute('name','theme-color');
    theme.setAttribute('content','#000000');
    if(!theme.parentElement) document.head.appendChild(theme);
  },[title]);
}

function Auth({api}:{api:Api}){
  const [register,setRegister]=useState(false);
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState('');
  const [notice,setNotice]=useState(''),[fields,setFields]=useState<Record<string,string>>({});
  const action=useAction();
  useWebChrome(register?'Create your account | Ravexzero':'Sign in | Ravexzero');
  const submit=()=>{
    const next:Record<string,string>={};
    if(register&&!name.trim()) next.name='Enter your name.';
    if(!email.trim()||!email.includes('@')) next.email='Enter a valid email.';
    if(!password) next.password='Enter your password.';
    else if(register&&password.length<8) next.password='Password must be at least 8 characters.';
    setFields(next);
    if(Object.keys(next).length) return;
    void action.run(async()=>{
      setNotice('');
      const result=await api.auth(register?'/api/auth/register':'/api/auth/login',{email:email.trim(),password,...(register?{name:name.trim()}:{})});
      if(result.needs_confirmation){setNotice(result.message||'Confirm your email before signing in.');setRegister(false);setPassword('');}
    });
  };
  return <KeyboardAvoidingView behavior={Platform.OS==='android'?undefined:'padding'} style={{flex:1,backgroundColor:c.bg}}>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:24}} keyboardShouldPersistTaps="handled">
      <View style={{width:'100%',maxWidth:384,gap:16}}>
        <View style={{width:40,height:40,borderRadius:8,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,alignItems:'center',justifyContent:'center',alignSelf:'center'}}>
          <Image source={logo} style={{width:20,height:20}}/>
        </View>
        <Text accessibilityRole="header" style={{color:c.text,fontSize:20,fontWeight:'600',textAlign:'center',letterSpacing:-0.3}}>{register?'Create your account':'Sign in to Ravexzero'}</Text>
        <Text style={{color:c.faint,fontSize:14,textAlign:'center'}}>
          {register?'Already have one? ':'New here? '}
          <Text onPress={()=>{setRegister(!register);action.setError('');setFields({});}} style={{color:c.text,fontWeight:'500'}}>{register?'Sign in':'Create an account'}</Text>
        </Text>
        <View style={{gap:14,marginTop:12}}>
          {register&&<Field label="Name" value={name} onChangeText={setName} autoComplete="name" error={fields.name} placeholder="Ada Lovelace"/>}
          <Field label="Email" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} autoComplete="email" value={email} onChangeText={setEmail} error={fields.email} placeholder="you@company.com"/>
          <Field label="Password" secureTextEntry value={password} onChangeText={setPassword} autoComplete={register?'new-password':'password'} error={fields.password} placeholder="••••••••"/>
          <Notice error={action.error}/>
          {notice?<Txt>{notice}</Txt>:null}
          <Button primary busy={action.busy} label={register?'Create account':'Sign in'} onPress={submit}/>
        </View>
        <Text style={{color:c.faint,fontSize:12,textAlign:'center',lineHeight:18,marginTop:12}}>
          By continuing you agree to the{' '}
          <Text onPress={()=>void openExternal('https://zero.ravexcode.com/legal/tos')} style={{color:c.muted,textDecorationLine:'underline'}}>Terms of service</Text>.
        </Text>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function greeting(){
  const hour=new Date().getHours();
  if(hour<12) return 'Good morning';
  if(hour<19) return 'Good afternoon';
  return 'Good evening';
}

function ProjectCard({project,onOpen}:{project:Project;onOpen:()=>void}){
  const open=(project.tickets||[]).filter(t=>!t.is_completed).length;
  return <Pressable accessibilityRole="button" accessibilityLabel={`Open project ${project.name}`} onPress={onOpen} style={({pressed})=>[{flexGrow:1,flexBasis:240,maxWidth:'100%',gap:10,borderWidth:1,borderColor:pressed?c.lineHover:c.line,backgroundColor:pressed?c.hover:c.surface,borderRadius:12,padding:16}]}>
    <View style={{gap:2}}>
      <Text numberOfLines={1} style={{color:c.text,fontSize:14,fontWeight:'500'}}>{project.name}</Text>
      <StatusDot status={project.status}/>
    </View>
    <Text numberOfLines={2} style={styles.muted}>{project.description||'No description'}</Text>
    <View style={{flexDirection:'row',justifyContent:'space-between',gap:8,marginTop:4}}>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,flex:1}}>
        {(project.tags||[]).slice(0,3).map(tag=><Text key={tag} style={{color:c.faint,fontSize:12,borderWidth:1,borderColor:c.line,borderRadius:6,paddingHorizontal:6,paddingVertical:2}}>{tag}</Text>)}
      </View>
      <Text style={{color:c.faint,fontSize:12}}>{open} open · {project.integrants?.length||0} members</Text>
    </View>
  </Pressable>;
}

function Dashboard({account,onProjects,onTodo,onBuild,onOpen}:{account:Account;onProjects:()=>void;onTodo:()=>void;onBuild:()=>void;onOpen:(id:number)=>void}){
  const projects=account.teams||[];
  const todos=account.profile.to_do_list||[];
  const openTasks=todos.flatMap(list=>list.tasks||[]).filter(task=>!task.isCompleted).length;
  const openIssues=projects.flatMap(project=>project.tickets||[]).filter(ticket=>!ticket.is_completed).length;
  const first=(account.profile.display_name||'').split(' ')[0];
  const onlyProject=projects.length===1?projects[0]:undefined;
  const stats=[
    {label:'Projects',value:projects.length,onPress:onProjects},
    {label:'Open tasks',value:openTasks,onPress:onTodo},
    {label:'Open issues',value:openIssues,onPress:onlyProject?()=>onOpen(onlyProject.project_id):onProjects},
  ];
  return <ScrollView contentContainerStyle={{padding:20,gap:28,paddingBottom:40}}>
    <View style={{gap:4}}>
      <Text style={styles.title}>{greeting()}{first?`, ${first}`:''}</Text>
      <Txt muted>{projects.length?"Here's what's happening across your workspace.":'Create a project to get started.'}</Txt>
    </View>
    {projects.length?<>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        {stats.map(stat=><Pressable key={stat.label} accessibilityRole="button" accessibilityLabel={`${stat.label}: ${stat.value}`} onPress={stat.onPress} style={({pressed})=>[{flexGrow:1,flexBasis:160,borderWidth:1,borderColor:c.line,backgroundColor:pressed?c.hover:c.surface,borderRadius:12,padding:16,gap:4}]}>
          <Text style={{color:c.faint,fontSize:12,fontWeight:'500'}}>{stat.label}</Text>
          <Text style={{color:c.text,fontSize:24,fontWeight:'600'}}>{stat.value}</Text>
        </Pressable>)}
      </View>
      <View style={{gap:10}}>
        <Text style={styles.heading}>Projects</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
          {projects.slice(0,6).map(project=><ProjectCard key={project.project_id} project={project} onOpen={()=>onOpen(project.project_id)}/>)}
        </View>
      </View>
    </>:<Empty title="Create your first project" label="A project holds your issues, boards and team. Its progress shows up here once you have one." action={<Button primary label="Create project" onPress={onBuild}/>}/>}
  </ScrollView>;
}

function Projects({account,onOpen,onBuild}:{account:Account;onOpen:(id:number)=>void;onBuild:()=>void}){
  const projects=account.teams||[];
  const [filter,setFilter]=useState('');
  const visible=projects.filter(project=>(project.name+' '+(project.tags||[]).join(' ')).toLowerCase().includes(filter.toLowerCase()));
  return <ScrollView contentContainerStyle={{padding:20,gap:16,paddingBottom:40}} keyboardShouldPersistTaps="handled">
    <Field label="Search projects" placeholder="Search by name or tag…" value={filter} onChangeText={setFilter}/>
    {visible.length?<View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{visible.map(project=><ProjectCard key={project.project_id} project={project} onOpen={()=>onOpen(project.project_id)}/>)}</View>
      :<Empty title={projects.length?'No matching projects':'No projects yet'} label={projects.length?'Try another name or tag.':'Create a project to track issues, boards and schedules.'} action={!projects.length?<Button primary label="New project" onPress={onBuild}/>:undefined}/>}
  </ScrollView>;
}

function Workspace({api,session,onLogout}:{api:Api;session:Tokens;onLogout:()=>void}){
  const {width}=useWindowDimensions();
  const [page,setPage]=useState<WorkspacePage>('dashboard');
  const [projectId,setProjectId]=useState<number|null>(null);
  const [view,setView]=useState<ProjectView>('overview');
  const [account,setAccount]=useState<Account|null>(null);
  const action=useAction();
  const refresh=async()=>{const next=await api.request<Account>('/api/users/me');setAccount(next);};
  useEffect(()=>{void action.run(refresh);},[session.token]);
  const project=account?.teams?.find(item=>item.project_id===projectId)||null;

  const go=(next:WorkspacePage)=>{setProjectId(null);setView('overview');setPage(next);};
  const open=(id:number)=>{setPage('projects');setProjectId(id);setView('overview');};

  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(projectId!==null&&view!=='overview'){setView('overview');return true;}
      if(projectId!==null){setProjectId(null);return true;}
      if(page!=='dashboard'){go('dashboard');return true;}
      return false;
    });
    return ()=>sub.remove();
  },[page,projectId,view]);

  const title=project?`${project.name}`:page==='dashboard'?'Dashboard':page==='projects'?'Projects':page==='build'?'New project':page==='todo'?'To Do lists':page==='ai'?'Ravexzero AI':page==='profile'?'My profile':'Settings';
  useEffect(()=>{
    if(Platform.OS==='web'&&typeof document!=='undefined') document.title=`${title} | Ravexzero`;
  },[title]);

  if(!account) return <View style={{flex:1,justifyContent:'center',padding:24,gap:12,backgroundColor:c.bg}}>{action.busy?<Loading/>:<><Notice error={action.error}/><Button label="Retry" onPress={()=>void action.run(refresh)}/><Button label="Sign out" onPress={onLogout}/></>}</View>;

  const headerAction=!project&&(page==='dashboard'||page==='projects')?<Pressable accessibilityRole="button" accessibilityLabel="New project" onPress={()=>go('build')} style={{minHeight:width>=768?32:44,paddingHorizontal:12,borderRadius:6,backgroundColor:c.text,flexDirection:'row',alignItems:'center',gap:6}}>
    <Icon name="plus" color={c.onMain} size={16}/>
    <Text style={{color:c.onMain,fontSize:13,fontWeight:'600'}}>New project</Text>
  </Pressable>:null;

  return <Shell account={account} page={page} project={project} view={view} onPage={go} onProjectView={setView} onLogout={onLogout} title={title} action={headerAction}>
    <Notice error={action.error}/>
    {projectId!==null&&<ProjectScreen key={projectId} id={projectId} view={view} api={api} account={account} onView={setView} onBack={()=>setProjectId(null)} onChanged={refresh}/>}
    {projectId===null&&page==='dashboard'&&<Dashboard account={account} onProjects={()=>go('projects')} onTodo={()=>go('todo')} onBuild={()=>go('build')} onOpen={open}/>}
    {projectId===null&&page==='projects'&&<Projects account={account} onOpen={open} onBuild={()=>go('build')}/>}
    {projectId===null&&page==='build'&&<ScrollView contentContainerStyle={{padding:20,gap:16}}><ProjectBuilder api={api} account={account} refresh={refresh} onOpen={open}/></ScrollView>}
    {projectId===null&&page==='todo'&&<Todos api={api} account={account} refresh={refresh}/>}
    {projectId===null&&page==='ai'&&<AI api={api} account={account}/>}
    {projectId===null&&page==='settings'&&<Settings api={api} account={account} refresh={refresh} onDeleted={onLogout}/>}
    {projectId===null&&page==='profile'&&<Profile account={account} onSettings={()=>go('settings')}/>}
  </Shell>;
}

export default function App(){
  const [session,setSession]=useState<Tokens|null>(null),[ready,setReady]=useState(false);
  const api=useMemo(()=>new Api(setSession),[]);
  useEffect(()=>{void api.restore().then(setSession).finally(()=>setReady(true));},[api]);
  useWebChrome('Ravexzero');
  return <SafeAreaProvider><SafeAreaView style={{flex:1,backgroundColor:c.bg}} edges={['top','bottom','left','right']}><StatusBar style="light"/><WelcomeGate>{!ready?<Loading/>:session?<Workspace api={api} session={session} onLogout={()=>void api.setSession(null)}/>:<Auth api={api}/>}</WelcomeGate></SafeAreaView></SafeAreaProvider>;
}
