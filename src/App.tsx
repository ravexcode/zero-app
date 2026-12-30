import React,{useEffect,useMemo,useState} from 'react';
import {BackHandler,Image,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {Api, type Tokens} from './api';
import {Button,Card,Choices,Empty,Field,H,Loading,Notice,Row,Txt,c,styles,useAction} from './ui';
import {type Account,type Project,type Status,statuses} from './types';
import {ProjectScreen} from './ProjectScreen';
import {Todos,AI,Settings} from './WorkspaceScreens';
import {ProjectBuilder} from './Extras';
type Page='Dashboard'|'Projects'|'To-do'|'AI chat'|'Settings';
const nav:Page[]=['Dashboard','Projects','To-do','AI chat','Settings'];
const logo=require('../assets/mark.png');
function Auth({api}:{api:Api}){
 const [register,setRegister]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[notice,setNotice]=useState('');
 const action=useAction();
 return <KeyboardAvoidingView behavior={Platform.OS==='android'?undefined:'padding'} style={{flex:1}}><ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:24}}>
 <View style={{width:'100%',maxWidth:420,gap:22}}>
 <Image source={logo} style={{width:80,height:80,alignSelf:'center'}}/><View style={{gap:4}}><Text style={[styles.title,{textAlign:'center'}]}>{register?'Create your account':'Sign in to Zero'}</Text><Text style={[styles.muted,{textAlign:'center'}]}>Your developer workspace.</Text></View>
 <Card>{register&&<Field label="Name" value={name} onChangeText={setName}/>}<Field label="Email" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} value={email} onChangeText={setEmail}/><Field label="Password" secureTextEntry value={password} onChangeText={setPassword}/>
 <Notice error={action.error}/>{notice?<Txt>{notice}</Txt>:null}<Button primary label={action.busy?'Please wait…':register?'Create account':'Sign in'} disabled={action.busy||!email.trim()||!password||(register&&!name.trim())} onPress={()=>void action.run(async()=>{setNotice('');const result=await api.auth(register?'/api/auth/register':'/api/auth/login',{email:email.trim(),password,...(register?{name:name.trim()}:{})});if(result.needs_confirmation){setNotice(result.message);setRegister(false);setPassword('');}})}/>
 <Button label={register?'Already have an account? Sign in':'Create an account'} onPress={()=>{setRegister(!register);action.setError('');}}/></Card>
 <Text style={[styles.muted,{textAlign:'center'}]}>zero.ravexcode.com</Text></View></ScrollView></KeyboardAvoidingView>
}
function ProjectForm({api,onSaved}:{api:Api;onSaved:()=>Promise<void>}){
 const [name,setName]=useState(''),[description,setDescription]=useState(''),[status,setStatus]=useState<Status>('Backlog'),[tags,setTags]=useState('');
 const a=useAction();return <Card><H>New project</H><Field label="Name" value={name} onChangeText={setName}/><Field label="Description" multiline value={description} onChangeText={setDescription}/><Txt muted>Status</Txt><Choices values={statuses} value={status} onChange={setStatus}/><Field label="Tags (comma separated)" value={tags} onChangeText={setTags}/><Notice error={a.error}/><Button primary label="Create project" disabled={a.busy||!name.trim()} onPress={()=>void a.run(async()=>{await api.request('/api/projects','POST',{name:name.trim(),description,tags:tags.split(',').map(t=>t.trim()).filter(Boolean),status});setName('');setDescription('');setTags('');await onSaved();})}/></Card>
}
function ProjectList({projects,onOpen}:{projects:Project[];onOpen:(id:number)=>void}){
 return projects.length?<View style={{gap:10}}>{projects.map(p=><Pressable key={p.project_id} onPress={()=>onOpen(p.project_id)} accessibilityRole="button" style={({pressed})=>[styles.card,pressed&&{backgroundColor:c.hover}]}><Row><Text style={{color:c.text,fontWeight:'600',fontSize:16,flex:1}}>{p.name}</Text><Txt muted>{p.status}</Txt></Row>{p.description?<Txt muted>{p.description}</Txt>:null}<Row>{p.tags?.map(t=><Text key={t} style={{color:c.muted,backgroundColor:c.active,padding:6,borderRadius:5,fontSize:12}}>{t}</Text>)}</Row><Txt muted>{p.integrants?.length||0} members · {p.tickets?.length||0} tickets</Txt></Pressable>)}</View>:<Empty label="No projects yet. Create your first project to get started."/>;
}
function Dashboard({account,go,open}:{account:Account;go:(p:Page)=>void;open:(id:number)=>void}){
 const projects=account.teams||[],todos=account.profile.to_do_list||[],tickets=projects.flatMap(p=>p.tickets||[]),tasks=todos.flatMap(t=>t.tasks||[]);
 const stats=[['Projects',projects.length],['Open tickets',tickets.filter(t=>!t.is_completed).length],['Pending tasks',tasks.filter(t=>!t.isCompleted).length],['AI sessions',account.profile.ai_sessions?.length||0]] as const;
 return <><View style={{gap:6}}><Text style={styles.title}>Overview</Text><Txt muted>Welcome back, {account.profile.display_name||account.user.email}.</Txt></View><Row style={{gap:12,alignItems:'stretch'}}>{stats.map(([label,n])=><Card key={label} style={{flexGrow:1,flexBasis:140}}><Txt muted>{label}</Txt><Text style={{color:c.text,fontSize:32,fontWeight:'600'}}>{n}</Text></Card>)}</Row><Card><H>Project status</H>{statuses.map(s=><Row key={s}><Text style={{color:c.muted,width:86,fontSize:12}}>{s}</Text><View style={{height:6,backgroundColor:c.active,flex:1,borderRadius:5}}><View style={{height:6,backgroundColor:c.text,borderRadius:5,width:((projects.length?projects.filter(p=>p.status===s).length/projects.length*100:0)+'%') as `${number}%`}}/></View><Txt>{projects.filter(p=>p.status===s).length}</Txt></Row>)}</Card><Row><H>Projects</H><View style={{flex:1}}/><Button label="All projects" onPress={()=>go('Projects')}/></Row><ProjectList projects={projects.slice(0,5)} onOpen={open}/><Row><Button label="To-do lists" onPress={()=>go('To-do')}/><Button label="AI chat" onPress={()=>go('AI chat')}/></Row></>
}
function Workspace({api,session,onLogout}:{api:Api;session:Tokens;onLogout:()=>void}){
 const {width}=useWindowDimensions(),desktop=width>=850;
 const [page,setPage]=useState<Page>('Dashboard'),[projectId,setProjectId]=useState<number|null>(null),[account,setAccount]=useState<Account|null>(null),[create,setCreate]=useState(false),[builder,setBuilder]=useState(false),[filter,setFilter]=useState('');
 const action=useAction();
 const refresh=async()=>{const next=await api.request<Account>('/api/users/me');setAccount(next);};
 useEffect(()=>{void action.run(refresh);},[session.token]);
 const go=(next:Page)=>{setProjectId(null);setPage(next);};
 const open=(id:number)=>{setPage('Projects');setProjectId(id);};
 useEffect(()=>{const h=BackHandler.addEventListener('hardwareBackPress',()=>{if(projectId!==null){setProjectId(null);return true;}if(page!=='Dashboard'){go('Dashboard');return true;}return false;});return()=>h.remove();},[page,projectId]);
 if(!account)return <View style={{flex:1,justifyContent:'center',padding:24,gap:12}}>{action.busy?<Loading/>:<><Notice error={action.error}/><Button label="Retry" onPress={()=>void action.run(refresh)}/><Button label="Sign out" onPress={onLogout}/></>}</View>;
 const sidebar=<View style={{gap:5}}>{nav.map(n=><Pressable key={n} accessibilityRole="button" accessibilityState={{selected:page===n}} onPress={()=>go(n)} style={{paddingVertical:12,paddingHorizontal:desktop?14:10,borderRadius:7,backgroundColor:page===n?c.active:'transparent'}}><Text style={{color:page===n?c.text:c.muted,fontSize:13,fontWeight:page===n?'600':'400'}}>{n}</Text></Pressable>)}</View>;
 return <View style={{flex:1,flexDirection:desktop?'row':'column',backgroundColor:c.bg}}>
 {desktop&&<View style={{width:216,padding:16,gap:18}}><Row><Image source={logo} style={{width:40,height:40}}/><Text style={{color:c.text,fontSize:21,fontWeight:'600'}}>Zero</Text></Row>{sidebar}<View style={{flex:1}}/><Txt>{account.profile.display_name}</Txt><Txt muted>{account.profile.plan} plan</Txt><Button label="Sign out" onPress={onLogout}/></View>}
 <View style={{flex:1,backgroundColor:c.panel,borderWidth:desktop?1:0,borderColor:c.line,borderRadius:desktop?12:0,margin:desktop?8:0,marginLeft:0,overflow:'hidden'}}>
 <Row style={{padding:desktop?16:12,borderBottomWidth:1,borderColor:c.line}}>{!desktop&&<Image source={logo} style={{width:32,height:32}}/>}<Txt>{projectId!==null?'Projects / Workspace':page}</Txt><View style={{flex:1}}/><Button label="Refresh" disabled={action.busy} onPress={()=>void action.run(refresh)}/>{!desktop&&<Button label="Sign out" onPress={onLogout}/>}</Row>
 {!desktop&&<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0,borderBottomWidth:1,borderColor:c.line}} contentContainerStyle={{padding:6,gap:5}}>{nav.map(n=><Button key={n} label={n} primary={page===n} onPress={()=>go(n)}/>)}</ScrollView>}
 <ScrollView keyboardShouldPersistTaps="handled" style={{flex:1}} contentContainerStyle={{padding:desktop?26:15,gap:18,paddingBottom:36}}><Notice error={action.error}/>
 {page==='Dashboard'&&<Dashboard account={account} go={go} open={open}/>}
 {page==='Projects'&&(projectId!==null?<ProjectScreen key={projectId} id={projectId} api={api} account={account} onBack={()=>setProjectId(null)} onChanged={refresh}/>:<><Row><Text style={styles.title}>Projects</Text><View style={{flex:1}}/><Button label={builder?'Close AI builder':'Build with AI'} onPress={()=>{setBuilder(!builder);setCreate(false);}}/><Button primary label={create?'Cancel':'+ New project'} onPress={()=>{setCreate(!create);setBuilder(false);}}/></Row>{builder&&<ProjectBuilder api={api} account={account} refresh={refresh} onOpen={open}/>} {create&&<ProjectForm api={api} onSaved={async()=>{await refresh();setCreate(false);}}/>}<Field label="Search projects" placeholder="Search by name or tag" value={filter} onChangeText={setFilter}/><ProjectList projects={(account.teams||[]).filter(p=>(p.name+' '+(p.tags||[]).join(' ')).toLowerCase().includes(filter.toLowerCase()))} onOpen={open}/></>)}
 {page==='To-do'&&<Todos api={api} account={account} refresh={refresh}/>}
 {page==='AI chat'&&<AI api={api} account={account}/>}
 {page==='Settings'&&<Settings api={api} account={account} refresh={refresh}/>}
 </ScrollView></View></View>
}
export default function App(){
 const [session,setSession]=useState<Tokens|null>(null),[ready,setReady]=useState(false);
 const api=useMemo(()=>new Api(setSession),[]);
 useEffect(()=>{void api.restore().then(setSession).finally(()=>setReady(true));},[api]);
 return <SafeAreaProvider><SafeAreaView style={{flex:1,backgroundColor:c.bg}} edges={['top','bottom','left','right']}><StatusBar style="light"/>{!ready?<Loading/>:session?<Workspace api={api} session={session} onLogout={()=>void api.setSession(null)}/>:<Auth api={api}/>}</SafeAreaView></SafeAreaProvider>
}
