import React, {useState} from 'react';
import {ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps, type ViewProps} from 'react-native';

export const c={
  bg:'#000000',
  panel:'#070707',
  surface:'#0c0c0c',
  hover:'#141414',
  active:'#1a1a1a',
  line:'#1c1c1c',
  lineHover:'#2e2e2e',
  muted:'#a3a3a3',
  faint:'#808080',
  text:'#fafafa',
  onMain:'#0a0a0a',
  success:'#4ade80',
  warning:'#facc15',
  danger:'#f87171',
  sky:'#38bdf8',
  amber:'#fbbf24',
};

export const statusColor: Record<string,string> = {
  Backlog: c.faint,
  Planning: c.sky,
  'In progress': c.amber,
  'On Hold': c.danger,
  Done: c.text,
};

export const styles=StyleSheet.create({
  text:{color:c.text,fontSize:14,lineHeight:21},
  muted:{color:c.muted,fontSize:13,lineHeight:20},
  faint:{color:c.faint,fontSize:12,lineHeight:18},
  title:{color:c.text,fontSize:24,fontWeight:'600',letterSpacing:-0.4},
  heading:{color:c.text,fontSize:16,fontWeight:'600',letterSpacing:-0.2},
  card:{backgroundColor:c.surface,borderColor:c.line,borderWidth:1,borderRadius:12,padding:16,gap:12},
  row:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},
  input:{minHeight:44,color:c.text,backgroundColor:c.panel,borderWidth:1,borderColor:c.line,borderRadius:8,paddingHorizontal:12,paddingVertical:10,fontSize:16},
  button:{minHeight:44,borderRadius:8,paddingHorizontal:14,paddingVertical:10,alignItems:'center',justifyContent:'center',borderWidth:1,flexDirection:'row',gap:8},
  label:{fontSize:13,color:c.muted,fontWeight:'500'},
  divider:{height:1,backgroundColor:c.line},
});

export const Txt=({children,muted=false,faint=false}:React.PropsWithChildren<{muted?:boolean;faint?:boolean}>)=><Text style={faint?styles.faint:muted?styles.muted:styles.text}>{children}</Text>;
export const H=({children}:React.PropsWithChildren)=><Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
export const Card=({children,style,...props}:ViewProps)=><View {...props} style={[styles.card,style]}>{children}</View>;
export const Row=({children,style,...props}:ViewProps)=><View {...props} style={[styles.row,style]}>{children}</View>;

export function Button({label,onPress,primary=false,disabled=false,danger=false,busy=false,block=false}:{label:string;onPress:()=>void;primary?:boolean;disabled?:boolean;danger?:boolean;busy?:boolean;block?:boolean}){
  const {width}=useWindowDimensions();
  const compact=width>=768;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:disabled||busy,busy}} disabled={disabled||busy} onPress={onPress} style={({pressed})=>[styles.button,{minHeight:compact?36:44,alignSelf:block?'stretch':'flex-start',backgroundColor:primary?c.text:pressed?c.active:c.surface,borderColor:primary?c.text:c.line,opacity:disabled?.4:1}]}>
    {busy?<ActivityIndicator color={primary?c.bg:c.text} size="small"/>:null}
    <Text style={{color:primary?c.onMain:danger?c.danger:c.text,fontSize:13,fontWeight:'600'}}>{label}</Text>
  </Pressable>;
}

export function Field({label,error,...props}:TextInputProps&{label:string;error?:string}){
  const {width}=useWindowDimensions();
  const [focused,setFocused]=useState(false);
  return <View style={{gap:6}}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={c.faint}
      selectionColor="#d4d4d4"
      onFocus={()=>setFocused(true)}
      onBlur={()=>setFocused(false)}
      {...props}
      style={[styles.input,{fontSize:width>=768&&Platform.OS==='web'?14:16,borderColor:error?c.danger:focused?c.text:c.line},props.multiline?{minHeight:96,textAlignVertical:'top'}:{},props.style]}
    />
    {error?<Text accessibilityRole="alert" style={{color:c.danger,fontSize:13,lineHeight:20}}>{error}</Text>:null}
  </View>;
}

export function Choices<T extends string>({values,value,onChange,labels}:{values:readonly T[];value:T;onChange:(v:T)=>void;labels?:Partial<Record<T,string>>}){
  return <Row>{values.map(v=><Button key={v} label={labels?.[v]||v} primary={v===value} onPress={()=>onChange(v)}/>)}</Row>;
}

export function Empty({title,label,action}:{title?:string;label:string;action?:React.ReactNode}){
  return <View style={{alignItems:'center',gap:10,borderWidth:1,borderStyle:'dashed',borderColor:c.line,borderRadius:12,paddingVertical:40,paddingHorizontal:20}}>
    {title?<Text style={{color:c.text,fontSize:14,fontWeight:'600'}}>{title}</Text>:null}
    <Text style={[styles.muted,{textAlign:'center'}]}>{label}</Text>
    {action}
  </View>;
}

export function Notice({error}:{error:string}){
  return error?<Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{color:c.danger,fontSize:13,lineHeight:22}}>{error}</Text>:null;
}

export function Status({text}:{text:string}){
  return text?<Text accessibilityLiveRegion="polite" style={styles.muted}>{text}</Text>:null;
}

export function useAction(){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const run=async(fn:()=>Promise<void>)=>{
    if(busy)return;
    setBusy(true);setError('');
    try{await fn();}
    catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{setBusy(false);}
  };
  return {busy,error,run,setError};
}

export const Loading=()=> <ActivityIndicator color={c.text} style={{margin:24}} accessibilityLabel="Loading"/>;

export function PageHeader({title,count,action}:{title:string;count?:number;action?:React.ReactNode}){
  return <View style={{minHeight:48,paddingHorizontal:16,borderBottomWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:12,backgroundColor:c.panel}}>
    <Text accessibilityRole="header" style={{color:c.text,fontSize:14,fontWeight:'500',flex:1}}>{title}{typeof count==='number'?<Text style={{color:c.faint}}>  {count}</Text>:null}</Text>
    {action}
  </View>;
}

export function StatusDot({status}:{status:string}){
  return <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
    <View style={{width:6,height:6,borderRadius:3,backgroundColor:statusColor[status]||c.faint}}/>
    <Text style={styles.faint}>{status}</Text>
  </View>;
}
