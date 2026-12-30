import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, BackHandler, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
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

function RisingGradient(){
  const {height}=useWindowDimensions();
  const rise=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    let alive=true;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced=>{
      if(!alive)return;
      if(reduced){ rise.setValue(1); return; }
      Animated.timing(rise,{toValue:1,duration:1400,useNativeDriver:false}).start();
    });
    return ()=>{alive=false;};
  },[rise]);
  const gradientHeight=rise.interpolate({inputRange:[0,1],outputRange:[0,Math.max(280,height*0.62)]});
  return <Animated.View pointerEvents="none" style={{position:'absolute',left:0,right:0,bottom:0,height:gradientHeight,overflow:'hidden'}}>
    <LinearGradient colors={['rgba(0,0,0,0)','rgba(255,255,255,0.06)','rgba(255,255,255,0.16)']} locations={[0,0.45,1]} style={{flex:1}}/>
  </Animated.View>;
}

function Auth({api}:{api:Api}){
  const [register,setRegister]=useState(false);
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState('');
  const [notice,setNotice]=useState(''),[fields,setFields]=useState<Record<string,string>>({}),[showPassword,setShowPassword]=useState(false);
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
    <RisingGradient/>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:24}} keyboardShouldPersistTaps="handled">
      <View style={{width:'100%',maxWidth:320,gap:8}}>
        <View style={{width:40,height:40,borderRadius:8,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,alignItems:'center',justifyContent:'center',alignSelf:'center',marginBottom:16}}>
          <Image source={logo} style={{width:20,height:20}}/>
        </View>
        <Text accessibilityRole="header" style={{color:c.text,fontSize:20,fontWeight:'600',textAlign:'center',letterSpacing:-0.3}}>{register?'Create your account':'Sign in to Ravexzero'}</Text>
        <Text style={{color:c.faint,fontSize:14,textAlign:'center'}}>
          {register?'Already have one? ':'New here? '}
          <Text onPress={()=>{setRegister(!register);action.setError('');setFields({});}} style={{color:c.text,fontWeight:'500'}}>{register?'Sign in':'Create an account'}</Text>
        </Text>
        <View style={{gap:14,marginTop:20}}>
          <Pressable accessibilityRole="button" accessibilityLabel="Continue with GitHub" onPress={()=>void openExternal('https://zero.ravexcode.com/auth/signin')} style={{minHeight:40,borderRadius:6,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8}}>
            <Icon name="github" color={c.text} size={16}/>
            <Text style={{color:c.text,fontSize:14,fontWeight:'500'}}>Continue with GitHub</Text>
          </Pressable>
          <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
            <View style={{flex:1,height:1,backgroundColor:c.line}}/>
            <Text style={{color:c.faint,fontSize:12}}>or</Text>
            <View style={{flex:1,height:1,backgroundColor:c.line}}/>
          </View>
          {register&&<Field label="Name" value={name} onChangeText={setName} autoComplete="name" error={fields.name} placeholder="Ada Lovelace"/>}
          <Field label="Email" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} autoComplete="email" value={email} onChangeText={setEmail} error={fields.email} placeholder="you@company.com"/>
          <View>
            <Field label="Password" secureTextEntry={!showPassword} value={password} onChangeText={setPassword} autoComplete={register?'new-password':'password'} error={fields.password} placeholder="••••••••"/>
            <Pressable accessibilityRole="button" accessibilityLabel={showPassword?'Hide password':'Show password'} onPress={()=>setShowPassword(value=>!value)} style={{position:'absolute',right:4,top:28,width:40,height:40,alignItems:'center',justifyContent:'center'}}>
              <Icon name={showPassword?'eye':'eye-off'} color={c.faint} size={16}/>
            </Pressable>
          </View>
          <Notice error={action.error}/>
          {notice?<Txt>{notice}</Txt>:null}
          <Button block primary busy={action.busy} label={register?'Create account':'Sign in'} onPress={submit}/>
        </View>
        <Text style={{color:c.faint,fontSize:12,textAlign:'center',lineHeight:18,marginTop:20}}>
          By continuing you agree to our{' '}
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
  return <Pressable accessibilityRole="button" accessibilityLabel={`Open project ${project.name}`} onPress={onOpen} style={({pressed})=>[{width:'100%',maxWidth:280,gap:10,borderWidth:1,borderColor:pressed?c.lineHover:c.line,backgroundColor:pressed?c.hover:c.surface,borderRadius:12,padding:16}]}>
    <View style={{gap:2}}>
      <Text numberOfLines={1} style={{color:c.text,fontSize:14,fontWeight:'500'}}>{project.name}</Text>
      <StatusDot status={project.status}/>
    </View>
    <Text numberOfLines={2} style={styles.muted}>{project.description||'No description'}</Text>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:2}}>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,flex:1}}>
        {(project.tags||[]).slice(0,3).map(tag=><Text key={tag} style={{color:c.faint,fontSize:12,borderWidth:1,borderColor:c.line,borderRadius:6,paddingHorizontal:6,paddingVertical:2}}>{tag}</Text>)}
      </View>
      <View style={{flexDirection:'row',gap:10}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Icon name="issues" color={c.faint} size={13}/><Text style={{color:c.faint,fontSize:12}}>{open}</Text></View>
        <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Icon name="members" color={c.faint} size={13}/><Text style={{color:c.faint,fontSize:12}}>{project.integrants?.length||0}</Text></View>
      </View>
    </View>
  </Pressable>;
}

function ChartCard({title,summary,onSummary,children}:{title:string;summary?:string;onSummary?:()=>void;children:React.ReactNode}){
  return <View style={{flexGrow:1,flexBasis:220,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,padding:16,gap:12,minHeight:148}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8}}>
      <Text style={{color:c.text,fontSize:13,fontWeight:'500'}}>{title}</Text>
      {summary?(onSummary?<Pressable accessibilityRole="button" accessibilityLabel={summary} onPress={onSummary}><Text style={{color:c.faint,fontSize:12}}>{summary}</Text></Pressable>:<Text style={{color:c.faint,fontSize:12}}>{summary}</Text>):null}
    </View>
    {children}
  </View>;
}

function BarRow({label,value,max,dot}:{label:string;value:number;max:number;dot?:string}){
  return <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    {dot?<View style={{width:7,height:7,borderRadius:4,backgroundColor:dot}}/>:null}
    <Text style={{color:c.muted,fontSize:12,flexShrink:1,minWidth:72,maxWidth:140}} numberOfLines={1}>{label}</Text>
    <View style={{flex:1,height:6,borderRadius:99,backgroundColor:c.active}}>
      <View style={{width:`${max?Math.round(value/max*100):0}%`,height:6,borderRadius:99,backgroundColor:'#d4d4d4'}}/>
    </View>
    <Text style={{color:c.text,fontSize:12,width:28,textAlign:'right'}}>{value}</Text>
  </View>;
}

function Dashboard({account,onProjects,onTodo,onAi,onBuild,onOpen}:{account:Account;onProjects:()=>void;onTodo:()=>void;onAi:()=>void;onBuild:()=>void;onOpen:(id:number)=>void}){
  const projects=account.teams||[];
  const todos=account.profile.to_do_list||[];
  const openTaskRows=todos.flatMap((list,listIndex)=>(list.tasks||[]).map((task,taskIndex)=>({task,list,listIndex,taskIndex}))).filter(row=>!row.task.isCompleted);
  const openIssues=projects.flatMap(project=>(project.tickets||[]).map((ticket,index)=>({ticket,index,project}))).filter(row=>!row.ticket.is_completed);
  const first=(account.profile.display_name||'').split(' ')[0];
  const onlyProject=projects.length===1?projects[0]:undefined;
  const stats=[
    {label:'Projects',value:projects.length,icon:'projects' as const,onPress:onProjects},
    {label:'Open tasks',value:openTaskRows.length,icon:'todo' as const,onPress:onTodo},
    {label:'Open issues',value:openIssues.length,icon:'issues' as const,onPress:onlyProject?()=>onOpen(onlyProject.project_id):onProjects},
  ];
  const priorityMax=Math.max(1,...(['High','Medium','Low'] as const).map(level=>openIssues.filter(row=>row.ticket.importance===level).length));
  const statusMax=Math.max(1,...statusesCount(projects));
  return <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingVertical:28,gap:28,paddingBottom:48,maxWidth:1100,width:'100%',alignSelf:'center'}}>
    <View style={{gap:4}}>
      <Text style={{color:c.text,fontSize:24,fontWeight:'600',letterSpacing:-0.4}}>{greeting()}{first?`, ${first}`:''}</Text>
      <Txt muted>{projects.length?"Here's what's happening across your workspace.":'Create a project to get started.'}</Txt>
    </View>
    {projects.length?<>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        {stats.map(stat=><Pressable key={stat.label} accessibilityRole="button" accessibilityLabel={`${stat.label}: ${stat.value}`} onPress={stat.onPress} style={({pressed})=>[{flexGrow:1,flexBasis:180,borderWidth:1,borderColor:c.line,backgroundColor:pressed?c.hover:c.surface,borderRadius:12,padding:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}]}>
          <View style={{gap:4}}>
            <Text style={{color:c.faint,fontSize:12,fontWeight:'500'}}>{stat.label}</Text>
            <Text style={{color:c.text,fontSize:24,fontWeight:'600'}}>{stat.value}</Text>
          </View>
          <View style={{width:36,height:36,borderRadius:8,borderWidth:1,borderColor:c.line,backgroundColor:c.panel,alignItems:'center',justifyContent:'center'}}>
            <Icon name={stat.icon} color={c.faint} size={16}/>
          </View>
        </Pressable>)}
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        <ChartCard title="Open issues by priority" summary={`${openIssues.length} open`}>
          {openIssues.length?(['High','Medium','Low'] as const).map(level=><BarRow key={level} label={level} value={openIssues.filter(row=>row.ticket.importance===level).length} max={priorityMax}/>):<Text style={{color:c.faint,fontSize:13,textAlign:'center',marginTop:18}}>No open issues.</Text>}
        </ChartCard>
        <ChartCard title="Projects by status" summary={`${projects.length} total`}>
          {(['Backlog','Planning','In progress','On Hold','Done'] as const).map(status=><BarRow key={status} label={status} value={projects.filter(project=>project.status===status).length} max={statusMax} dot={status==='Planning'?c.sky:status==='In progress'?c.amber:status==='On Hold'?c.danger:status==='Done'?c.text:c.faint}/>)}
        </ChartCard>
        <ChartCard title="Completed tasks by list" summary={`${todos.flatMap(list=>list.tasks||[]).filter(task=>task.isCompleted).length} of ${todos.flatMap(list=>list.tasks||[]).length} done`}>
          {todos.filter(list=>(list.tasks||[]).length).slice(0,5).map(list=><View key={list.title} style={{flexDirection:'row',justifyContent:'space-between',gap:8}}>
            <Text numberOfLines={1} style={{color:c.muted,fontSize:12,flex:1}}>{list.title}</Text>
            <Text style={{color:c.text,fontSize:12}}>{(list.tasks||[]).filter(task=>task.isCompleted).length} of {(list.tasks||[]).length}</Text>
          </View>)}
          {!todos.some(list=>(list.tasks||[]).length)&&<Text style={{color:c.faint,fontSize:13}}>No tasks yet.</Text>}
        </ChartCard>
      </View>
      <Text style={{color:c.text,fontSize:14,fontWeight:'500'}}>Widgets</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        <ChartCard title="Latest issues">
          {openIssues.length?openIssues.slice(0,4).map(row=><Pressable key={`${row.project.project_id}-${row.index}`} onPress={()=>onOpen(row.project.project_id)} style={{flexDirection:'row',justifyContent:'space-between',gap:8,paddingVertical:6}}>
            <Text numberOfLines={1} style={{color:c.text,fontSize:13,flex:1}}>{row.ticket.title}</Text>
            <Text style={{color:c.faint,fontSize:12}}>{row.project.name}</Text>
          </Pressable>):<Text style={{color:c.faint,fontSize:13,textAlign:'center',marginTop:12}}>No open issues across your projects.</Text>}
        </ChartCard>
        <ChartCard title="To do" summary="View all" onSummary={onTodo}>
          {openTaskRows.length?openTaskRows.slice(0,4).map(row=><View key={`${row.listIndex}-${row.taskIndex}`} style={{flexDirection:'row',justifyContent:'space-between',gap:8,paddingVertical:6}}>
            <Text numberOfLines={1} style={{color:c.text,fontSize:13,flex:1}}>{row.task.title}</Text>
            <Text style={{color:c.faint,fontSize:12}}>{row.list.title}</Text>
          </View>):<Text style={{color:c.faint,fontSize:13}}>No open tasks.</Text>}
        </ChartCard>
      </View>
      <View style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,padding:16,gap:8}}>
        <View style={{flexDirection:'row',justifyContent:'space-between'}}>
          <Text style={{color:c.text,fontSize:13,fontWeight:'500'}}>Projects</Text>
          <Pressable onPress={onProjects}><Text style={{color:c.faint,fontSize:12}}>View all</Text></Pressable>
        </View>
        {projects.slice(0,5).map(project=><Pressable key={project.project_id} onPress={()=>onOpen(project.project_id)} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:8}}>
          <Text style={{color:c.text,fontSize:13}}>{project.name}</Text>
          <StatusDot status={project.status}/>
        </Pressable>)}
      </View>
      <View style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,padding:16,gap:8}}>
        <View style={{flexDirection:'row',justifyContent:'space-between'}}>
          <Text style={{color:c.text,fontSize:13,fontWeight:'500'}}>Recent chats</Text>
          <Pressable onPress={onAi}><Text style={{color:c.faint,fontSize:12}}>Open AI</Text></Pressable>
        </View>
        {(account.profile.ai_sessions||[]).length?(account.profile.ai_sessions||[]).slice(0,4).map(chat=><Text key={chat.id} style={{color:c.text,fontSize:13,paddingVertical:4}}>{chat.title}</Text>)
          :<Text style={{color:c.faint,fontSize:13}}>No chats yet. Start a conversation.</Text>}
      </View>
    </>:<Empty title="No projects yet" label="Create a project to track issues, boards and schedules." action={<Button primary label="New project" onPress={onBuild}/>}/>}
  </ScrollView>;
}

function statusesCount(projects:Project[]){
  return (['Backlog','Planning','In progress','On Hold','Done'] as const).map(status=>projects.filter(project=>project.status===status).length);
}

function Projects({account,onOpen,onBuild}:{account:Account;onOpen:(id:number)=>void;onBuild:()=>void}){
  const projects=account.teams||[];
  const [filter,setFilter]=useState('');
  const visible=projects.filter(project=>(project.name+' '+(project.tags||[]).join(' ')).toLowerCase().includes(filter.toLowerCase()));
  return <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingVertical:28,gap:16,paddingBottom:48,maxWidth:1100,width:'100%',alignSelf:'center'}} keyboardShouldPersistTaps="handled">
    {projects.length>3&&<Field label="Search projects" placeholder="Search by name or tag…" value={filter} onChangeText={setFilter}/>}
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

  const showHeader=!project&&page!=='settings'&&page!=='profile';
  const headerAction=!project&&(page==='dashboard'||page==='projects')?<Pressable accessibilityRole="button" accessibilityLabel="New project" onPress={()=>go('build')} style={{minHeight:width>=768?32:44,paddingHorizontal:12,borderRadius:6,backgroundColor:c.text,flexDirection:'row',alignItems:'center',gap:6}}>
    <Icon name="plus" color={c.onMain} size={16}/>
    <Text style={{color:c.onMain,fontSize:13,fontWeight:'600'}}>New project</Text>
  </Pressable>:null;

  return <Shell account={account} page={page} project={project} view={view} onPage={go} onProjectView={setView} onLogout={onLogout} title={title} action={headerAction} header={showHeader}>
    <Notice error={action.error}/>
    {projectId!==null&&<ProjectScreen key={projectId} id={projectId} view={view} api={api} account={account} onView={setView} onBack={()=>setProjectId(null)} onChanged={refresh}/>}
    {projectId===null&&page==='dashboard'&&<Dashboard account={account} onProjects={()=>go('projects')} onTodo={()=>go('todo')} onAi={()=>go('ai')} onBuild={()=>go('build')} onOpen={open}/>}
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
