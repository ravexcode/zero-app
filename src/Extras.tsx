import React, {useEffect, useState} from 'react';
import {Text, View} from 'react-native';
import {Api} from './api';
import {Button, Card, Choices, Field, H, Notice, Row, Txt, c, useAction} from './ui';
import type {Account, Status} from './types';

export const builtinModels=['deepseek/deepseek-v4.1-flash-1214','openai/gpt-6.3-astra','anthropic/claude-opus-5.6','google/gemini-helium','xiaomi/mimo-v2.6-pro','stepfun/step-5','minimax/minimax-m4'];
type Spec={project:{name:string;description:string;status:Status;tags:string[]};kanban:Record<string,{title:string}[]>;tickets:{title:string;message:string;importance:string}[];calendar:{title:string;description:string;date:string}[]};

export function ProjectBuilder({api,account,refresh,onOpen}:{api:Api;account:Account;refresh:()=>Promise<void>;onOpen:(id:number)=>void}){
  const [name,setName]=useState(''),[description,setDescription]=useState(''),[status,setStatus]=useState<Status>('Backlog'),[tags,setTags]=useState('');
  const [prompt,setPrompt]=useState(''),[provider,setProvider]=useState('openrouter'),[model,setModel]=useState(''),[spec,setSpec]=useState<Spec|null>(null);
  const create=useAction();
  const ai=useAction();
  const providers=account.profile.ai||[];
  const models=provider==='openrouter'?builtinModels:providers.find(item=>item.name===provider)?.models||[];
  return <View style={{gap:16}}>
    <Text style={{color:c.text,fontSize:24,fontWeight:'600'}}>New project</Text>
    <Card>
      <H>Create a project</H>
      <Field label="Name" value={name} onChangeText={setName} placeholder="Checkout redesign"/>
      <Field label="Description" multiline value={description} onChangeText={setDescription}/>
      <Choices values={['Backlog','Planning','In progress','On Hold','Done'] as const} value={status} onChange={setStatus}/>
      <Field label="Tags" value={tags} onChangeText={setTags} placeholder="web, api"/>
      <Notice error={create.error}/>
      <Button primary busy={create.busy} label="Create project" onPress={()=>void create.run(async()=>{if(!name.trim()) throw new Error('Enter a project name.'); const response=await api.request<{team?:{project_id:number};project_id?:number}>('/api/projects','POST',{name:name.trim(),description,tags:tags.split(',').map(tag=>tag.trim()).filter(Boolean),status}); await refresh(); const id=response.team?.project_id??response.project_id; if(typeof id==='number') onOpen(id);})}/>
    </Card>
    <Card>
      <H>Build with AI</H>
      <Field label="Describe your project" multiline value={prompt} onChangeText={setPrompt} placeholder="A mobile app for…"/>
      <Choices values={Array.from(new Set(['openrouter',...providers.map(item=>item.name)]))} value={provider} onChange={value=>{setProvider(value);setModel('');setSpec(null);}}/>
      <Txt muted>Model</Txt>
      <Choices values={models} value={model} onChange={setModel}/>
      <Notice error={ai.error}/>
      <Button busy={ai.busy} label="Generate project plan" onPress={()=>void ai.run(async()=>{if(!model||!prompt.trim()) throw new Error('Choose a model and describe the project.'); const response=await api.request<{spec:Spec}>('/api/ai/build-project/generate','POST',{provider,model,messages:[{role:'user',content:prompt.trim()}]}); setSpec(response.spec);})}/>
      {spec&&<><H>Review generated project</H><Txt>{spec.project.name} · {spec.project.status}</Txt><Txt muted>{spec.project.description}</Txt>
        <Button primary busy={ai.busy} label="Create this project" onPress={()=>void ai.run(async()=>{const response=await api.request<{team:{project_id:number}}>('/api/ai/build-project/commit','POST',{spec}); await refresh(); onOpen(response.team.project_id);})}/>
        <Button label="Discard preview" onPress={()=>setSpec(null)}/></>}
    </Card>
  </View>;
}

type Plan='plus'|'pro'|'ultra';
type TeamState={team:{id:string;name:string;lead_name:string}|null;role:'lead'|'member'|null;members:{user_id:string;name:string;email:string;plan:Plan;status:string;current_plan:string}[];invoice:{total:number;subtotal:number;discount:number;members:number}|null;invites:{team_id:string;team_name:string;lead_name:string;plan:Plan}[]};

export function Teams({api}:{api:Api}){
  const [state,setState]=useState<TeamState|null>(null),[name,setName]=useState(''),[email,setEmail]=useState(''),[plan,setPlan]=useState<Plan>('plus');
  const action=useAction();
  const load=async()=>{const data=await api.request<TeamState>('/api/teams');setState(data);setName(data.team?.name||'');};
  useEffect(()=>{void action.run(load);},[]);
  const mutate=(path:string,method:string,body:unknown)=>action.run(async()=>{const data=await api.request<TeamState>(path,method,body);setState(data);setName(data.team?.name||'');});
  return <Card>
    <H>Billing team</H>
    <Notice error={action.error}/>
    {!state?<Button busy={action.busy} label="Load team" onPress={()=>void action.run(load)}/>:<>
      {state.team?<>
        <Txt>{state.team.name} · {state.role}</Txt>
        <Txt muted>Lead: {state.team.lead_name}</Txt>
        {state.role==='lead'&&<><Field label="Team name" value={name} onChangeText={setName}/><Button busy={action.busy} label="Rename team" onPress={()=>void mutate('/api/teams','PATCH',{name})}/></>}
        {state.members.map(member=><View key={member.user_id}><Txt>{member.name} · {member.email}</Txt><Txt muted>{member.status} · {member.plan}</Txt></View>)}
        {state.invoice&&<Txt muted>Estimated team invoice: USD ${(state.invoice.total/100).toFixed(2)}</Txt>}
        {state.role==='lead'&&<><Field label="Invite email" value={email} onChangeText={setEmail} autoCapitalize="none"/><Choices values={['plus','pro','ultra'] as const} value={plan} onChange={setPlan}/><Button busy={action.busy} label="Invite to team" onPress={()=>void mutate('/api/teams/members','POST',{email,plan})}/></>}
      </>:<>
        <Field label="New team name" value={name} onChangeText={setName}/>
        <Button primary busy={action.busy} label="Create team" onPress={()=>void mutate('/api/teams','POST',{name})}/>
      </>}
      {state.invites.map(invite=><View key={invite.team_id}><Txt>{invite.team_name} · {invite.lead_name} · {invite.plan}</Txt><Row><Button busy={action.busy} label="Accept" onPress={()=>void mutate('/api/teams/invites','POST',{team_id:invite.team_id,accept:true})}/><Button busy={action.busy} label="Decline" onPress={()=>void mutate('/api/teams/invites','POST',{team_id:invite.team_id,accept:false})}/></Row></View>)}
    </>}
  </Card>;
}

export function Support({api}:{api:Api}){
  const [kind,setKind]=useState<'suggestions'|'bugs'>('suggestions'),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[steps,setSteps]=useState(''),[email,setEmail]=useState(''),[sent,setSent]=useState('');
  const action=useAction();
  return <Card>
    <H>Support</H>
    <Choices values={['suggestions','bugs'] as const} value={kind} onChange={setKind} labels={{suggestions:'Suggestion',bugs:'Bug'}}/>
    <Field label="Title" value={title} onChangeText={setTitle}/>
    <Field label="Description" multiline value={description} onChangeText={setDescription}/>
    {kind==='bugs'&&<Field label="Steps to reproduce" multiline value={steps} onChangeText={setSteps}/>}
    <Field label="Contact email" value={email} onChangeText={setEmail} autoCapitalize="none"/>
    <Notice error={action.error}/>
    {sent?<Txt>{sent}</Txt>:null}
    <Button busy={action.busy} label="Submit" onPress={()=>void action.run(async()=>{
      if(!title.trim()||!description.trim()||(kind==='bugs'&&!steps.trim())) throw new Error('Fill in the required fields.');
      const result=await api.request<{message:string}>('/api/support/'+kind,'POST',{title:title.trim(),description:description.trim(),email,...(kind==='bugs'?{steps,version:'zero-app 0.1.0',error_date:new Date().toISOString().slice(0,10)}:{})});
      setSent(result.message); setTitle(''); setDescription(''); setSteps('');
    })}/>
  </Card>;
}
