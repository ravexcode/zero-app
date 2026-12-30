import React, {useEffect, useMemo, useState} from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';
import * as Crypto from 'expo-crypto';
import {Api} from './api';
import {moveCard, dateIsValid, planAtLeast} from './domain';
import {Diagram} from './Diagram';
import {Button, Card, Choices, Empty, Field, H, Loading, Notice, Row, Status, StatusDot, Txt, styles, c, useAction} from './ui';
import {type Account, type Project, type Status as ProjectStatus, type Ticket, type Lane, type Board, lanes, laneLabels, statuses, emptyBoard, type GraphNode, type Edge} from './types';
import type {ProjectView} from './shell';
import {openExternal} from './links';

type Props={api:Api;project:Project;account:Account;reload:()=>Promise<void>;onView:(view:ProjectView)=>void};
const route=(p:Project,sub='')=>'/api/projects/'+p.project_id+sub;
const displayName=(a:Account)=>a.profile.display_name||a.user.email;
const isAdmin=(project:Project,account:Account)=>project.owner_id===account.user.id||Boolean(project.integrants?.some(member=>member.id===account.user.id&&(member.type==='admin'||member.type==='owner')));

function Locked({feature}:{feature:string}){
  return <Empty title={`${feature} needs a higher plan`} label="Upgrade on zero.ravexcode.com to use this tool. The rest of the project stays available."/>;
}

function Overview({project:p,onView}:Props){
  return <ScrollView contentContainerStyle={{paddingHorizontal:28,paddingVertical:24,gap:22,paddingBottom:40}}>
    <View style={{gap:8}}>
      <Text style={{color:c.text,fontSize:40,fontWeight:'600',letterSpacing:-1}}>{p.name}</Text>
      <Text style={{color:c.muted,fontSize:16}}>{p.description||'No description'}</Text>
      <Row style={{marginTop:8}}>{(p.tags||[]).map(tag=><Text key={tag} style={{color:c.text,fontSize:13,backgroundColor:'#2a2a2a',borderRadius:999,paddingHorizontal:14,paddingVertical:6}}>{tag}</Text>)}</Row>
      <Text style={{color:c.faint,fontSize:13,marginTop:4}}>Team ID: {p.project_id}</Text>
      <StatusDot status={p.status}/>
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:16}}>
      <View style={{flexGrow:1,flexBasis:280,minHeight:280,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:10,padding:18,gap:8}}>
        <Text style={{color:c.text,fontSize:18,fontWeight:'500'}}>{p.name} integrants</Text>
        <View style={{height:1,backgroundColor:c.line,marginVertical:6}}/>
        {(p.integrants||[]).map(member=><View key={member.id} style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8}}>
          <View style={{width:32,height:32,borderRadius:16,borderWidth:1,borderColor:c.line,alignItems:'center',justifyContent:'center'}}>
            <Text style={{color:c.text,fontSize:12}}>{(member.username||member.email||'?').slice(0,1).toUpperCase()}</Text>
          </View>
          <View style={{flex:1}}>
            <Text style={{color:c.text,fontSize:15,fontWeight:'500'}}>{member.username||member.email}</Text>
            <Text style={{color:c.muted,fontSize:13}}>{member.email}</Text>
          </View>
          <Text style={{color:c.text,fontSize:12,fontWeight:'600',letterSpacing:1.4}}>{(member.type||'Member').toUpperCase()}</Text>
        </View>)}
      </View>
      <View style={{flexGrow:1,flexBasis:280,minHeight:280,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:10,padding:18,gap:8}}>
        <Text style={{color:c.text,fontSize:18,fontWeight:'500'}}>{p.name} issues</Text>
        <View style={{height:1,backgroundColor:c.line,marginVertical:6}}/>
        {(p.tickets||[]).length?(p.tickets||[]).slice(0,8).map((ticket,index)=><Pressable key={index} onPress={()=>onView('tickets')} style={{paddingVertical:8}}><Text style={styles.text}>{ticket.title}</Text></Pressable>)
          :<Pressable onPress={()=>onView('tickets')} style={{flex:1,alignItems:'center',justifyContent:'center',gap:8,paddingVertical:36}}>
            <View style={{width:42,height:42,borderRadius:21,borderWidth:2,borderColor:c.faint,alignItems:'center',justifyContent:'center'}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:c.faint}}/></View>
            <Text style={{color:c.muted,fontSize:22,fontWeight:'500'}}>No issues found!</Text>
            <Text style={{color:c.faint,fontSize:14}}>Try creating a new one…</Text>
          </Pressable>}
      </View>
    </View>
  </ScrollView>;
}

function Tickets({api,project:p,account,reload}:Props){
  const [creating,setCreating]=useState(false);
  const [open,setOpen]=useState<number|null>(null);
  const [title,setTitle]=useState(''),[message,setMessage]=useState(''),[to,setTo]=useState(p.integrants?.[0]?.email||''),[importance,setImportance]=useState<Ticket['importance']>('Medium');
  const [errors,setErrors]=useState<Record<string,string>>({});
  const action=useAction();
  const selected=open===null?null:p.tickets?.[open];

  const save=()=>{
    const next:Record<string,string>={};
    if(!title.trim()) next.title='Enter a title.';
    if(!message.trim()) next.message='Enter a message.';
    if(!to.trim()) next.to='Choose an assignee.';
    setErrors(next);
    if(Object.keys(next).length) return;
    void action.run(async()=>{
      const original=open===null||creating?undefined:p.tickets?.[open];
      const ticket:Ticket={...original,creator:original?.creator||displayName(account),creator_id:original?.creator_id||account.user.id,to:to.trim(),title:title.trim(),message,importance};
      await api.request(route(p,'/tickets'),creating||open===null?'POST':'PUT',creating||open===null?ticket:{ticketIndex:open,ticket});
      setTitle('');setMessage('');setCreating(false);setOpen(null);await reload();
    });
  };

  if(creating|| (open!==null && selected && creating)) {
    // handled below
  }

  if(creating) return <ScrollView contentContainerStyle={{padding:20,gap:14}} keyboardShouldPersistTaps="handled">
    <Button label="Back to issues" onPress={()=>setCreating(false)}/>
    <Text style={styles.title}>Create issue</Text>
    <Field label="Title" value={title} onChangeText={setTitle} error={errors.title} placeholder="Short summary…"/>
    <Field label="Message" multiline value={message} onChangeText={setMessage} error={errors.message} placeholder="What should the team know…"/>
    <Field label="Assignee email" value={to} onChangeText={setTo} autoCapitalize="none" error={errors.to}/>
    <Choices values={['Low','Medium','High'] as const} value={importance} onChange={setImportance}/>
    <Notice error={action.error}/>
    <Button primary busy={action.busy} label="Create issue" onPress={save}/>
  </ScrollView>;

  if(selected&&open!==null) return <ScrollView contentContainerStyle={{padding:20,gap:14}} keyboardShouldPersistTaps="handled">
    <Button label="Back to issues" onPress={()=>setOpen(null)}/>
    <Text style={styles.title}>{selected.title}</Text>
    <Txt muted>{selected.importance} · {selected.is_completed?'Completed':'Open'} · {selected.creator||'Unknown'} → {selected.to}</Txt>
    <Txt>{selected.message}</Txt>
    <Field label="Title" value={title||selected.title} onChangeText={setTitle}/>
    <Field label="Message" multiline value={message||selected.message} onChangeText={setMessage}/>
    <Notice error={action.error}/>
    <Row>
      <Button primary busy={action.busy} label="Save issue" onPress={()=>{if(!title)setTitle(selected.title); if(!message)setMessage(selected.message); save();}}/>
      <Button busy={action.busy} label={selected.is_completed?'Reopen':'Mark complete'} onPress={()=>void action.run(async()=>{await api.request(route(p,'/tickets'),'PUT',{ticketIndex:open,ticket:{...selected,is_completed:!selected.is_completed}});await reload();setOpen(null);})}/>
    </Row>
  </ScrollView>;

  return <ScrollView contentContainerStyle={{paddingHorizontal:28,paddingVertical:20,gap:18,paddingBottom:40}}>
    <Row><Text style={{color:c.text,fontSize:28,fontWeight:'500',flex:1}}>{p.name} Tickets</Text><Button primary label="Create new +" onPress={()=>{setCreating(true);setTitle('');setMessage('');setOpen(null);}}/></Row>
    <Notice error={action.error}/>
    {!(p.tickets||[]).length&&<View style={{alignItems:'center',gap:14,paddingVertical:12}}>
      <View style={{width:'100%',maxWidth:420,opacity:0.9,gap:8}}>
        <View style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:10,padding:14,gap:6}}>
          <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={{color:c.text,fontWeight:'600'}}>Login redirect loops on Safari</Text><Text style={{color:c.faint,fontSize:11}}>EXAMPLE</Text></View>
          <Text style={{color:c.muted,fontSize:13}}>Assigned to Alex</Text>
          <Text style={{color:c.muted,fontSize:13}}>By Sam</Text>
          <Text style={{color:c.faint,fontSize:13}}>Message:</Text>
          <Text style={{color:c.muted,fontSize:13}}>After signing in, Safari keeps bouncing between /auth and /dashboard.</Text>
          <Text style={{color:c.danger,fontSize:12}}>● Importance: high</Text>
        </View>
      </View>
      <Text style={{color:c.text,fontSize:24,fontWeight:'600',textAlign:'center'}}>Track the project issues</Text>
      <Text style={{color:c.muted,fontSize:14,textAlign:'center',maxWidth:520}}>Start tracking project issues using Issue tracker provided by Ravexzero creating a new issue and setting it for your teammates</Text>
    </View>}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
      {(p.tickets||[]).map((ticket,index)=><Pressable key={index} accessibilityRole="button" accessibilityLabel={ticket.title} onPress={()=>{setOpen(index);setTitle(ticket.title);setMessage(ticket.message);setTo(ticket.to);setImportance(ticket.importance);}} style={{flexGrow:1,flexBasis:240,borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,padding:14,gap:8}}>
        <Text style={{color:c.text,fontWeight:'600'}}>{ticket.title}</Text>
        <Txt muted>{ticket.importance} · {ticket.is_completed?'Completed':'Open'}</Txt>
        <Text numberOfLines={3} style={styles.muted}>{ticket.message}</Text>
      </Pressable>)}
    </View>
  </ScrollView>;
}

function Kanban({api,project:p,account,reload}:Props){
  const [title,setTitle]=useState('');
  const action=useAction();
  const board=p.kanban_board||emptyBoard();
  const save=(next:Board)=>action.run(async()=>{await api.request(route(p,'/kanban'),'POST',{kanban_data:next});await reload();});
  const colors: Record<Lane,string>={todo:'#8a8f98',inprogress:'#f2c94c',done:'#4cb782',verified:c.text};
  return <View style={{flex:1}}>
    <View style={{padding:16,borderBottomWidth:1,borderColor:c.line,gap:10}}>
      <Text style={styles.title}>{p.name} Kanban board</Text>
      <Field label="New card" value={title} onChangeText={setTitle} placeholder="Add a card…"/>
      <Button primary busy={action.busy} label="Add to To do" onPress={()=>{if(!title.trim())return; void save({...board,todo:[...(board.todo||[]),{id:Crypto.randomUUID(),title:title.trim(),created_by:displayName(account)}]}); setTitle('');}}/>
      <Notice error={action.error}/>
    </View>
    <ScrollView horizontal contentContainerStyle={{padding:12,gap:12}}>
      {lanes.map(lane=><View key={lane} style={{width:280,backgroundColor:c.surface,borderWidth:1,borderColor:c.line,borderRadius:8}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,padding:12,borderBottomWidth:1,borderColor:c.line,backgroundColor:c.hover}}>
          <View style={{width:8,height:8,borderRadius:4,backgroundColor:colors[lane]}}/>
          <Text style={{color:c.text,fontWeight:'500'}}>{laneLabels[lane]}</Text>
        </View>
        <View style={{padding:8,gap:8}}>
          {(board[lane]||[]).map(card=><Card key={card.id}>
            <Txt>{card.title}</Txt>
            <Txt faint>{card.created_by}</Txt>
            <Row>{lanes.filter(dest=>dest!==lane).map(dest=><Button key={dest} label={laneLabels[dest]} disabled={action.busy} onPress={()=>void save(moveCard(board,lane,dest,card.id))}/>)}</Row>
          </Card>)}
          {!(board[lane]||[]).length&&<Txt faint>No cards</Txt>}
        </View>
      </View>)}
    </ScrollView>
  </View>;
}

function Calendar({api,project:p,account,reload}:Props){
  const now=new Date();
  const [cursor,setCursor]=useState({year:now.getFullYear(),month:now.getMonth()});
  const [selected,setSelected]=useState(now.toISOString().slice(0,10));
  const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[type,setType]=useState('deadline');
  const [confirm,setConfirm]=useState<number|null>(null);
  const action=useAction();
  const days=useMemo(()=>{
    const first=new Date(cursor.year,cursor.month,1);
    const start=first.getDay();
    const count=new Date(cursor.year,cursor.month+1,0).getDate();
    return [...Array(start).fill(null),...Array.from({length:count},(_,i)=>i+1)] as Array<number|null>;
  },[cursor]);
  const monthLabel=new Date(cursor.year,cursor.month,1).toLocaleString(undefined,{month:'long',year:'numeric'});
  const dayEvents=(p.calendar||[]).map((event,index)=>({event,index})).filter(({event})=>event.date.slice(0,10)===selected);

  return <ScrollView contentContainerStyle={{padding:16,gap:14,paddingBottom:40}} keyboardShouldPersistTaps="handled">
    <Row>
      <Button label="Previous month" onPress={()=>setCursor(value=>value.month===0?{year:value.year-1,month:11}:{year:value.year,month:value.month-1})}/>
      <Text style={[styles.heading,{flex:1,textAlign:'center'}]}>{monthLabel}</Text>
      <Button label="Next month" onPress={()=>setCursor(value=>value.month===11?{year:value.year+1,month:0}:{year:value.year,month:value.month+1})}/>
    </Row>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=><Text key={day} style={{width:'14.28%',textAlign:'center',color:c.faint,fontSize:12,paddingVertical:6}}>{day}</Text>)}
      {days.map((day,index)=>{
        const iso=day?`${cursor.year}-${String(cursor.month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`:'';
        const has=day? (p.calendar||[]).some(event=>event.date.slice(0,10)===iso):false;
        return <Pressable key={index} disabled={!day} onPress={()=>day&&setSelected(iso)} style={{width:'14.28%',minHeight:44,alignItems:'center',justifyContent:'center',backgroundColor:iso===selected?c.active:'transparent',borderRadius:8}}>
          <Text style={{color:day?c.text:'transparent'}}>{day||''}</Text>
          {has&&<View style={{width:4,height:4,borderRadius:2,backgroundColor:c.text,marginTop:2}}/>}
        </Pressable>;
      })}
    </View>
    <H>{selected}</H>
    {dayEvents.length?dayEvents.map(({event,index})=><Card key={index}>
      <H>{event.title}</H>
      <Txt muted>{event.type}</Txt>
      <Txt>{event.description}</Txt>
      {confirm===index?<Row><Button danger label="Delete event" busy={action.busy} onPress={()=>void action.run(async()=>{await api.request(route(p,'/calendar'),'DELETE',{eventIndex:index});setConfirm(null);await reload();})}/><Button label="Cancel" onPress={()=>setConfirm(null)}/></Row>
        :<Button danger label="Delete…" onPress={()=>setConfirm(index)}/>}
    </Card>):<Txt muted>No events on this day.</Txt>}
    <Card>
      <H>New event</H>
      <Field label="Title" value={title} onChangeText={setTitle}/>
      <Field label="Description" value={description} onChangeText={setDescription}/>
      <Choices values={['deadline','meeting','request','online-meeting','target-start']} value={type} onChange={setType}/>
      <Notice error={action.error}/>
      <Button primary busy={action.busy} label="Save event" onPress={()=>void action.run(async()=>{
        if(!title.trim()) throw new Error('Enter an event title.');
        if(!dateIsValid(selected)) throw new Error('Choose a valid date.');
        await api.request(route(p,'/calendar'),'POST',{event:{title:title.trim(),description,date:new Date(selected+'T12:00:00').toISOString(),type,color:'neutral',creatorId:account.user.id,creator:{id:account.user.id,email:account.user.email,username:displayName(account)}}});
        setTitle('');setDescription('');await reload();
      })}/>
    </Card>
  </ScrollView>;
}

function Graph({api,project:p,reload,erd}:{api:Api;project:Project;reload:()=>Promise<void>;erd:boolean}){
  const initialNodes=erd?p.ERD||[]:p.flowchart?.nodes||[];
  const initialEdges=erd?p.ERD_connections||[]:p.flowchart?.edges||[];
  const [nodes,setNodes]=useState<GraphNode[]>(initialNodes),[edges,setEdges]=useState<Edge[]>(initialEdges);
  const [label,setLabel]=useState(''),[columns,setColumns]=useState(''),[source,setSource]=useState(''),[target,setTarget]=useState(''),[selected,setSelected]=useState('');
  const action=useAction();
  const visible=nodes.filter(node=>!node.parentId);
  const shift=(x:number,y:number)=>setNodes(prev=>prev.map(node=>node.id===selected?{...node,position:{x:node.position.x+x,y:node.position.y+y}}:node));
  const add=()=>{
    if(!label.trim()) return;
    const id=Crypto.randomUUID();
    const cols=columns.split(',').map(item=>item.trim()).filter(Boolean).map((item,index)=>{const [name,...type]=item.split(/\s+/);return {key:id+'-'+index,name:name||'',type:type.join(' ')||'TEXT'};});
    const node:GraphNode={id,type:erd?'tableContainer':'default',position:{x:30+(visible.length%3)*230,y:30+Math.floor(visible.length/3)*180},data:erd?{tableName:label.trim(),columns:cols}:{label:label.trim()}};
    setNodes([...nodes,node,...(erd?cols.map((col,index)=>({id:'col-'+col.key,type:'columnHandle',parentId:id,extent:'parent',draggable:false,position:{x:0,y:38+index*36},data:{}})):[])]);
    setLabel('');setColumns('');
  };
  return <ScrollView contentContainerStyle={{padding:16,gap:12,paddingBottom:40}} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>{erd?'Database diagram':'Flowchart builder'}</Text>
    <Txt muted>Select a node, then move it with the position controls. Save when the diagram looks right.</Txt>
    <Diagram nodes={nodes} edges={edges} selected={selected} onSelect={setSelected}/>
    {selected&&<Row><Button label="Move left" onPress={()=>shift(-30,0)}/><Button label="Move up" onPress={()=>shift(0,-30)}/><Button label="Move down" onPress={()=>shift(0,30)}/><Button label="Move right" onPress={()=>shift(30,0)}/></Row>}
    <Field label={erd?'Table name':'Node label'} value={label} onChangeText={setLabel}/>
    {erd&&<Field label="Columns" value={columns} onChangeText={setColumns} placeholder="id INT, name TEXT"/>}
    <Button label={erd?'Add table':'Add node'} onPress={add}/>
    {nodes.length>1&&<><Field label="Connect from" value={source} onChangeText={setSource}/><Field label="Connect to" value={target} onChangeText={setTarget}/><Button label="Add connection" onPress={()=>{if(nodes.some(node=>node.id===source)&&nodes.some(node=>node.id===target)&&source!==target){setEdges([...edges,{id:Crypto.randomUUID(),source,target}]);setSource('');setTarget('');}}}/></>}
    <Notice error={action.error}/>
    <Button primary busy={action.busy} label="Save diagram" onPress={()=>void action.run(async()=>{await api.request(route(p,erd?'/erd':'/flowchart'),erd?'POST':'PUT',erd?{projectId:p.project_id,erd:nodes,connections:edges}:{nodes,edges});await reload();})}/>
    {visible.map(node=><Card key={node.id}><H>{String(node.data.tableName||node.data.label||node.id)}</H><Txt faint>{node.id}</Txt></Card>)}
  </ScrollView>;
}

function Members({api,project:p,account,reload}:Props){
  const [email,setEmail]=useState('');
  const [removeId,setRemoveId]=useState<string|null>(null);
  const action=useAction();
  const admin=isAdmin(p,account);
  return <ScrollView contentContainerStyle={{padding:20,gap:14}} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>Integrants</Text>
    <Card>
      <H>Invite member</H>
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="teammate@company.com"/>
      <Notice error={action.error}/>
      <Button primary busy={action.busy} label="Send invitation" onPress={()=>void action.run(async()=>{if(!email.includes('@')) throw new Error('Enter a valid email.'); await api.request(route(p,'/integrants/request'),'POST',{requested_email:email.trim()}); setEmail(''); await reload();})}/>
    </Card>
    {(p.integrants||[]).map(member=><Card key={member.id}>
      <H>{member.username||member.email}</H>
      <Txt muted>{member.email} · {member.type||'Member'}</Txt>
      {admin&&member.id!==account.user.id&&(removeId===member.id
        ?<Row><Button danger busy={action.busy} label="Remove member" onPress={()=>void action.run(async()=>{await api.request(route(p,'/integrants/remove-member'),'DELETE',{member_id:member.id});setRemoveId(null);await reload();})}/><Button label="Cancel" onPress={()=>setRemoveId(null)}/></Row>
        :<Button danger label="Remove…" onPress={()=>setRemoveId(member.id)}/>)}
    </Card>)}
  </ScrollView>;
}

type GithubIssue={number:number;title:string;state:string;url:string};
function Github({api,project:p,account,reload}:Props){
  const [owner,setOwner]=useState(p.github?.owner||'');
  const [repo,setRepo]=useState(p.github?.repo||'');
  const [mode,setMode]=useState<'live'|'mock'>('mock');
  const [issues,setIssues]=useState<GithubIssue[]>([]);
  const [connected,setConnected]=useState(Boolean(p.github));
  const [status,setStatus]=useState('');
  const [confirm,setConfirm]=useState(false);
  const action=useAction();
  const path=route(p,'/github');

  const load=async()=>{
    const response=await api.request<{mode:'live'|'mock';connection:{owner:string;repo:string}|null;issues:GithubIssue[];message?:string}>(path);
    setMode(response.mode||'mock');
    setConnected(Boolean(response.connection));
    setIssues(response.issues||[]);
    if(response.connection){setOwner(response.connection.owner);setRepo(response.connection.repo);}
    setStatus(response.connection?'Repository connected.':'Connect a repository to load its issues.');
  };
  useEffect(()=>{void action.run(load);},[path]);

  return <ScrollView contentContainerStyle={{paddingHorizontal:28,paddingVertical:24,gap:14,maxWidth:760,width:'100%'}} keyboardShouldPersistTaps="handled">
    <Text style={{color:c.text,fontSize:24,fontWeight:'600'}}>GitHub repository</Text>
    <Txt muted>{mode==='mock'?'No GitHub token is configured, so this project uses the local issue mock.':'Issues are loaded from GitHub with the configured token.'}</Txt>
    <View style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:10,padding:16,gap:12}}>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,alignItems:'flex-end'}}>
        <View style={{flexGrow:1,flexBasis:180}}><Field label="Owner" value={owner} onChangeText={setOwner} autoCapitalize="none" placeholder="ravexzero"/></View>
        <View style={{flexGrow:1,flexBasis:180}}><Field label="Repository" value={repo} onChangeText={setRepo} autoCapitalize="none" placeholder="demo"/></View>
        <Button primary busy={action.busy} label={connected?'Update repository':'Connect repository'} onPress={()=>void action.run(async()=>{
          if(!owner.trim()||!repo.trim()) throw new Error('Enter the repository owner and name.');
          const response=await api.request<{issues?:GithubIssue[];mode?:'live'|'mock'}>(path,'PUT',{owner:owner.trim(),repo:repo.trim()});
          setConnected(true); if(response.mode) setMode(response.mode); setIssues(response.issues||[]); setStatus('Repository connected.'); await reload();
        })}/>
      </View>
    </View>
    {connected&&(confirm
      ?<Row><Button danger busy={action.busy} label="Disconnect repository" onPress={()=>void action.run(async()=>{await api.request(path,'DELETE');setConnected(false);setIssues([]);setConfirm(false);setStatus('Repository disconnected.');await reload();})}/><Button label="Cancel" onPress={()=>setConfirm(false)}/></Row>
      :<Button label="Disconnect" onPress={()=>setConfirm(true)}/>)}
    <Notice error={action.error}/>
    <Status text={status}/>
    {issues.map(issue=><Pressable key={issue.number} accessibilityRole="link" accessibilityLabel={`Issue ${issue.number} ${issue.title}`} onPress={()=>void openExternal(issue.url)} style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:10,padding:14,gap:4}}>
      <Text style={{color:c.text,fontWeight:'500'}}>#{issue.number} {issue.title}</Text>
      <Txt muted>{issue.state}</Txt>
    </Pressable>)}
    {connected&&!issues.length&&!action.busy&&<Txt muted>No issues in this repository.</Txt>}
    {!planAtLeast(account.profile.plan,'plus')&&<Locked feature="GitHub"/>}
  </ScrollView>;
}

function SlackSettings({api,project:p}: {api:Api;project:Project}){
  const [channels,setChannels]=useState<string[]>([]);
  const [channel,setChannel]=useState('#ravexzero');
  const [connected,setConnected]=useState<string|null>(null);
  const [text,setText]=useState('Project update from Ravexzero');
  const [mode,setMode]=useState('mock');
  const [status,setStatus]=useState('');
  const action=useAction();
  const path=route(p,'/slack');
  const load=async()=>{
    const response=await api.request<{mode:string;channels:string[];connection:{channel:string}|null}>(path);
    setMode(response.mode); setChannels(response.channels||[]); setConnected(response.connection?.channel||null);
    if(response.connection?.channel) setChannel(response.connection.channel);
  };
  useEffect(()=>{void action.run(load);},[path]);
  return <Card>
    <H>Slack</H>
    <Txt muted>{mode==='mock'?'No Slack bot token is configured, so messages stay in the local mock.':'Messages are posted with the configured Slack bot token.'}</Txt>
    <Choices values={(channels.length?channels:[channel])} value={channel} onChange={setChannel}/>
    <Button busy={action.busy} label="Connect channel" onPress={()=>void action.run(async()=>{await api.request(path,'PUT',{channel});setConnected(channel);setStatus(`Connected to ${channel}.`);})}/>
    {connected&&<><Field label="Message" value={text} onChangeText={setText}/><Button primary busy={action.busy} label="Send to Slack" onPress={()=>void action.run(async()=>{if(!text.trim()) throw new Error('Enter a message.'); await api.request(path,'POST',{text:text.trim()}); setStatus('Message sent.');})}/></>}
    <Notice error={action.error}/><Status text={status}/>
  </Card>;
}

function ProjectSettings({api,project:p,account,reload,onBack}:Props&{onBack:()=>void}){
  const [name,setName]=useState(p.name),[description,setDescription]=useState(p.description||''),[tags,setTags]=useState((p.tags||[]).join(', ')),[status,setStatus]=useState<ProjectStatus>(p.status);
  const [confirm,setConfirm]=useState<'delete'|'leave'|null>(null);
  const action=useAction();
  const admin=isAdmin(p,account);
  return <ScrollView contentContainerStyle={{padding:20,gap:14,paddingBottom:40}} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>Project settings</Text>
    <Card>
      <H>General</H>
      <Field label="Name" value={name} onChangeText={setName}/>
      <Field label="Description" multiline value={description} onChangeText={setDescription}/>
      <Field label="Tags" value={tags} onChangeText={setTags}/>
      <Choices values={statuses} value={status} onChange={setStatus}/>
      <Button primary busy={action.busy} label="Save settings" onPress={()=>void action.run(async()=>{if(!name.trim()) throw new Error('Enter a project name.'); await api.request('/api/projects','PUT',{id:p.project_id,name:name.trim(),description,tags:tags.split(',').map(tag=>tag.trim()).filter(Boolean),status}); await reload();})}/>
    </Card>
    <Card>
      <H>Privacy</H>
      <Txt muted>{p.is_private?'This project is private.':'This project is visible to members.'}</Txt>
      <Button busy={action.busy} label={p.is_private?'Make project visible':'Make project private'} onPress={()=>void action.run(async()=>{await api.request(route(p,'/privacy'),'PUT',{is_private:!p.is_private}); await reload();})}/>
    </Card>
    {planAtLeast(account.profile.plan,'pro')?<SlackSettings api={api} project={p}/>:<Card><H>Slack</H><Txt muted>Slack integration needs a Pro plan or higher.</Txt></Card>}
    <Card>
      <H>Danger zone</H>
      {admin?(confirm==='delete'?<><Txt>Delete this project? This cannot be undone.</Txt><Row><Button danger busy={action.busy} label="Delete project" onPress={()=>void action.run(async()=>{await api.request(route(p),'DELETE'); onBack();})}/><Button label="Cancel" onPress={()=>setConfirm(null)}/></Row></>:<Button danger label="Delete project…" onPress={()=>setConfirm('delete')}/>)
        :(confirm==='leave'?<><Txt>Leave this project?</Txt><Row><Button danger busy={action.busy} label="Leave project" onPress={()=>void action.run(async()=>{await api.request(route(p,'/integrants/remove-member'),'DELETE',{member_id:account.user.id}); onBack();})}/><Button label="Cancel" onPress={()=>setConfirm(null)}/></Row></>:<Button danger label="Leave project…" onPress={()=>setConfirm('leave')}/>)}
    </Card>
    <Notice error={action.error}/>
  </ScrollView>;
}

export function ProjectScreen({id,view,api,account,onView,onBack,onChanged}:{id:number;view:ProjectView;api:Api;account:Account;onView:(view:ProjectView)=>void;onBack:()=>void;onChanged:()=>Promise<void>}){
  const [project,setProject]=useState<Project|null>(null);
  const action=useAction();
  const load=async()=>{const response=await api.request<{team:Project}>('/api/projects/'+id);setProject(response.team);};
  const reload=async()=>{await load();await onChanged();};
  useEffect(()=>{void action.run(load);},[id]);
  if(!project) return <View style={{padding:20,gap:12}}><Notice error={action.error}/>{action.busy?<Loading/>:<Button label="Retry loading" onPress={()=>void action.run(load)}/>}<Button label="Back to projects" onPress={onBack}/></View>;
  const props={api,project,account,reload,onView};
  const plus=planAtLeast(account.profile.plan,'plus');
  return <View style={{flex:1}}>
    {view==='overview'&&<Overview {...props}/>}
    {view==='tickets'&&<Tickets {...props}/>}
    {view==='integrants'&&<Members {...props}/>}
    {view==='kanban'&&(plus?<Kanban {...props}/>:<View style={{padding:20}}><Locked feature="Kanban"/></View>)}
    {view==='calendar'&&(plus?<Calendar {...props}/>:<View style={{padding:20}}><Locked feature="Calendar"/></View>)}
    {view==='erd'&&(plus?<Graph api={api} project={project} reload={reload} erd/>:<View style={{padding:20}}><Locked feature="Database diagram"/></View>)}
    {view==='flowchart'&&<Graph api={api} project={project} reload={reload} erd={false}/>}
    {view==='github'&&(plus?<Github {...props}/>:<View style={{padding:20}}><Locked feature="GitHub"/></View>)}
    {view==='settings'&&<ProjectSettings {...props} onBack={onBack}/>}
  </View>;
}
