import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';
import {Api} from './api';
import {Button, Card, Choices, Empty, Field, H, Loading, Notice, Row, Txt, styles, c, useAction} from './ui';
import type {Account, Chat, Provider, Task} from './types';
import {Teams, Support, builtinModels} from './Extras';

export function Todos({api,account,refresh}:{api:Api;account:Account;refresh:()=>Promise<void>}){
  const lists=account.profile.to_do_list||[];
  const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[text,setText]=useState(''),[selected,setSelected]=useState<number|null>(null);
  const action=useAction();
  const list=selected===null?undefined:lists[selected];
  const save=(tasks:Task[])=>action.run(async()=>{await api.request('/api/todos','PUT',{list_index:selected,tasks});await refresh();});
  return <ScrollView contentContainerStyle={{padding:20,gap:14,paddingBottom:40}} keyboardShouldPersistTaps="handled">
    <Notice error={action.error}/>
    {list?<>
      <Button label="All lists" onPress={()=>{setSelected(null);setText('');}}/>
      <Text style={styles.title}>{list.title}</Text>
      <Txt muted>{list.description}</Txt>
      {(list.tasks||[]).map((task,index)=><Row key={index}>
        <Button label={task.isCompleted?'Completed':'Open'} disabled={action.busy} onPress={()=>void save((list.tasks||[]).map((item,itemIndex)=>index===itemIndex?{...item,isCompleted:!item.isCompleted}:item))}/>
        <Text style={{color:c.text,flex:1,textDecorationLine:task.isCompleted?'line-through':'none'}}>{task.title}</Text>
        <Button danger label="Remove" disabled={action.busy} onPress={()=>void save((list.tasks||[]).filter((_,itemIndex)=>itemIndex!==index))}/>
      </Row>)}
      <Field label="New task" value={text} onChangeText={setText} placeholder="Add a task…"/>
      <Button primary busy={action.busy} label="Add task" onPress={()=>{if(!text.trim())return; void save([...(list.tasks||[]),{title:text.trim(),isCompleted:false}]); setText('');}}/>
    </>:<>
      <Card>
        <H>New list</H>
        <Field label="Title" value={title} onChangeText={setTitle}/>
        <Field label="Description" value={description} onChangeText={setDescription}/>
        <Button primary busy={action.busy} label="Create list" onPress={()=>void action.run(async()=>{if(!title.trim()||!description.trim()) throw new Error('Enter a title and a description.'); await api.request('/api/todos','POST',{list_title:title.trim(),list_description:description.trim(),tags:[]}); setTitle(''); setDescription(''); await refresh();})}/>
      </Card>
      {lists.map((item,index)=><Pressable key={index} accessibilityRole="button" onPress={()=>setSelected(index)} style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,padding:16,gap:6}}>
        <H>{item.title}</H>
        <Txt muted>{item.description}</Txt>
        <Txt faint>{item.tasks?.filter(task=>task.isCompleted).length||0}/{item.tasks?.length||0} completed</Txt>
      </Pressable>)}
      {!lists.length&&<Empty title="No to-do lists yet" label="Create a personal checklist. It stays next to your project work."/>}
    </>}
  </ScrollView>;
}

export function AI({api,account}:{api:Api;account:Account}){
  const [sessions,setSessions]=useState<Chat[]>([]),[chat,setChat]=useState<Chat|null>(null);
  const [provider,setProvider]=useState('openrouter'),[model,setModel]=useState(''),[prompt,setPrompt]=useState('');
  const action=useAction();
  const providers=account.profile.ai||[];
  const load=async()=>{const response=await api.request<{sessions:Chat[]}>('/api/ai/sessions');setSessions(response.sessions||[]);};
  useEffect(()=>{void action.run(load);},[]);
  const models=provider==='openrouter'?builtinModels:providers.find(item=>item.name===provider)?.models||[];
  const path=chat?'/api/ai/sessions/'+encodeURIComponent(chat.id):'';
  if(chat) return <View style={{flex:1}}>
    <ScrollView contentContainerStyle={{padding:16,gap:10,paddingBottom:20}}>
      <Button label="Sessions" disabled={action.busy} onPress={()=>{setChat(null);void action.run(load);}}/>
      <H>{chat.title}</H>
      <Txt faint>{chat.provider} / {chat.model}</Txt>
      {chat.messages.map(message=><Card key={message.id} style={{alignSelf:message.sent_by==='user'?'flex-end':'stretch',backgroundColor:message.sent_by==='user'?c.active:c.surface}}>
        <Txt faint>{message.sent_by==='user'?'You':'Assistant'}</Txt>
        <Text selectable style={styles.text}>{message.content}</Text>
      </Card>)}
      <Notice error={action.error}/>
    </ScrollView>
    <View style={{padding:12,borderTopWidth:1,borderColor:c.line,gap:8}}>
      <Field label="Message" placeholder="Ask anything…" multiline value={prompt} onChangeText={setPrompt}/>
      <Button primary busy={action.busy} label="Send" onPress={()=>void action.run(async()=>{
        if(!prompt.trim()) throw new Error('Enter a message.');
        const content=prompt.trim();
        const user=await api.request<{session:Chat}>(path+'/messages','POST',{sent_by:'user',content});
        setChat(user.session); setPrompt('');
        const messages=user.session.messages.map(item=>({role:item.sent_by,content:item.content}));
        const reply=await api.request<{content:string}>(chat.provider==='openrouter'?'/api/ai/openrouter/chat':'/api/ai/chat','POST',{provider:chat.provider,model:chat.model,messages});
        const result=await api.request<{session:Chat}>(path+'/messages','POST',{sent_by:'assistant',content:reply.content});
        setChat(result.session);
      })}/>
    </View>
  </View>;
  return <ScrollView contentContainerStyle={{padding:20,gap:14}} keyboardShouldPersistTaps="handled">
    <Notice error={action.error}/>
    {action.busy&&!sessions.length?<Loading/>:null}
    <Card>
      <H>New chat</H>
      <Txt muted>Choose a provider and model. Server-side subscription limits apply.</Txt>
      <Choices values={Array.from(new Set(['openrouter',...providers.map(item=>item.name)]))} value={provider} onChange={value=>{setProvider(value);setModel('');}}/>
      <Txt faint>Model</Txt>
      <Choices values={models} value={model} onChange={setModel}/>
      <Button primary busy={action.busy} label="Start chat" onPress={()=>void action.run(async()=>{if(!model) throw new Error('Choose a model.'); const response=await api.request<{session:Chat}>('/api/ai/sessions','POST',{title:'New chat',provider,model}); setChat(response.session);})}/>
    </Card>
    {sessions.map(session=><Pressable key={session.id} accessibilityRole="button" onPress={()=>void action.run(async()=>{const response=await api.request<{session:Chat}>('/api/ai/sessions/'+encodeURIComponent(session.id)); setChat(response.session);})} style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,padding:16,gap:4}}>
      <H>{session.title}</H>
      <Txt muted>{session.provider} · {session.model}</Txt>
    </Pressable>)}
    {!sessions.length&&!action.busy&&<Empty title="No chat sessions yet" label="Start a chat to ask about your workspace."/>}
  </ScrollView>;
}

export function Profile({account,onSettings}:{account:Account;onSettings:()=>void}){
  return <ScrollView contentContainerStyle={{padding:20,gap:14}}>
    <Text style={styles.title}>{account.profile.display_name||'Your profile'}</Text>
    <Txt muted>{account.user.email}</Txt>
    <Txt>{account.profile.plan} plan</Txt>
    <Button label="Edit profile" onPress={onSettings}/>
  </ScrollView>;
}

const sections=['profile','providers','mcp','support','billing','team','danger'] as const;

export function Settings({api,account,refresh,onDeleted}:{api:Api;account:Account;refresh:()=>Promise<void>;onDeleted:()=>void}){
  const [section,setSection]=useState<typeof sections[number]>('profile');
  const [name,setName]=useState(account.profile.display_name||''),[avatar,setAvatar]=useState(account.profile.avatar_url||'');
  const [provider,setProvider]=useState(''),[model,setModel]=useState(''),[url,setUrl]=useState(''),[key,setKey]=useState('');
  const [mcp,setMcp]=useState<{token:string;expires_at:string}|null>(null);
  const [confirm,setConfirm]=useState('');
  const action=useAction();
  const labels: Record<typeof sections[number], string> = {profile:'Profile',providers:'AI providers',mcp:'MCP',support:'Support',billing:'Billing',team:'Team',danger:'Danger zone'};
  return <ScrollView contentContainerStyle={{paddingHorizontal:24,paddingVertical:28,paddingBottom:48}} keyboardShouldPersistTaps="handled">
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:28,alignItems:'flex-start'}}>
      <View style={{width:200,gap:4}}>
        <Text style={{color:c.text,fontSize:22,fontWeight:'600'}}>Settings</Text>
        <Text style={{color:c.muted,fontSize:13,marginBottom:12}}>Your account, AI providers, MCP, support, billing, and team.</Text>
        {sections.map(item=><Pressable key={item} accessibilityRole="button" accessibilityState={{selected:section===item}} onPress={()=>setSection(item)} style={{minHeight:36,borderRadius:6,paddingHorizontal:12,justifyContent:'center',backgroundColor:section===item?c.active:'transparent'}}>
          <Text style={{color:section===item?c.text:c.muted,fontSize:14}}>{labels[item]}</Text>
        </Pressable>)}
      </View>
      <View style={{flex:1,minWidth:260,gap:12}}>
        <Notice error={action.error}/>
        {section==='profile'&&<View style={{borderWidth:1,borderColor:c.line,backgroundColor:c.surface,borderRadius:12,overflow:'hidden'}}>
          <View style={{padding:16,gap:4,borderBottomWidth:1,borderColor:c.line}}>
            <Text style={{color:c.text,fontSize:16,fontWeight:'600'}}>Profile</Text>
            <Text style={{color:c.muted,fontSize:13}}>How you appear in Ravexzero.</Text>
          </View>
          <View style={{padding:16,gap:14}}>
            <Field label="Profile photo" value={avatar} onChangeText={setAvatar} autoCapitalize="none" placeholder="https://example.com/…"/>
            <Field label="Username" value={name} onChangeText={setName}/>
            <View style={{gap:4}}>
              <Text style={{color:c.text,fontSize:14,fontWeight:'500'}}>Email</Text>
              <Text style={{color:c.muted,fontSize:13}}>The address used to sign in.</Text>
              <Text style={{color:c.text,fontSize:14}}>{account.user.email}</Text>
            </View>
            <Button primary busy={action.busy} label="Save" onPress={()=>void action.run(async()=>{if(!name.trim()) throw new Error('Enter a display name.'); await api.request('/api/users/update','PUT',{name:name.trim(),avatar_url:avatar.trim()}); await refresh();})}/>
          </View>
        </View>}
    {section==='providers'&&<Card>
      <H>AI providers</H>
      {(account.profile.ai||[]).map(item=><View key={item.name}><Txt>{item.name}</Txt><Txt muted>{item.models.join(', ')} · {item.has_key?'Key connected':'No key'}</Txt></View>)}
      <Field label="Provider name" value={provider} onChangeText={setProvider} autoCapitalize="none"/>
      <Field label="API key" value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none"/>
      <Field label="Models" value={model} onChangeText={setModel} placeholder="model-a, model-b"/>
      <Field label="Provider URL" value={url} onChangeText={setUrl} autoCapitalize="none" placeholder="https://…"/>
      <Button primary busy={action.busy} label="Save provider" onPress={()=>void action.run(async()=>{
        if(!provider.trim()||!key||!model.trim()) throw new Error('Enter a provider name, API key and at least one model.');
        const existing=(account.profile.ai||[]).filter(item=>item.name!==provider).map(item=>({...item,api_key:''}));
        const next:Provider={name:provider.trim(),api_key:key,models:model.split(',').map(item=>item.trim()).filter(Boolean),...(url?{url}:{})};
        await api.request('/api/users/update','POST',{ai:[...existing,next]}); setKey(''); await refresh();
      })}/>
    </Card>}
    {section==='mcp'&&<Card>
      <H>MCP server</H>
      <Text selectable style={styles.text}>https://zero.ravexcode.com/mcp</Text>
      <Txt muted>Personal tokens are generated by the server. Availability depends on your plan.</Txt>
      <Button busy={action.busy} label="Generate MCP token" onPress={()=>void action.run(async()=>setMcp(await api.request('/api/mcp/token','POST')))}/>
      {mcp&&<><Txt muted>Expires: {mcp.expires_at}</Txt><Text selectable style={styles.text}>{mcp.token}</Text><Button label="Hide token" onPress={()=>setMcp(null)}/></>}
    </Card>}
    {section==='support'&&<Support api={api}/>}
    {section==='billing'&&<Card><H>Billing</H><Txt>{account.profile.plan} plan</Txt><Txt muted>Billing is managed on zero.ravexcode.com.</Txt></Card>}
    {section==='team'&&<Teams api={api}/>}
    {section==='danger'&&<Card>
      <H>Danger zone</H>
      <Txt muted>Deleting the account removes your profile. Type DELETE to confirm.</Txt>
      <Field label="Confirmation" value={confirm} onChangeText={setConfirm} autoCapitalize="characters" placeholder="DELETE"/>
      <Button danger busy={action.busy} label="Delete account" onPress={()=>void action.run(async()=>{if(confirm!=='DELETE') throw new Error('Type DELETE to confirm.'); await api.request('/api/users/delete','DELETE'); onDeleted();})}/>
    </Card>}
      </View>
    </View>
  </ScrollView>;
}
