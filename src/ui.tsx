import React, {useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewProps} from 'react-native';
export const c={bg:'#000000',panel:'#070707',surface:'#0c0c0c',hover:'#141414',active:'#1a1a1a',line:'#1c1c1c',muted:'#a3a3a3',text:'#fafafa',success:'#4ade80',warning:'#facc15',danger:'#f87171'};
export const styles=StyleSheet.create({
 text:{color:c.text,fontSize:14,lineHeight:21},muted:{color:c.muted,fontSize:13,lineHeight:20},title:{color:c.text,fontSize:29,fontWeight:'600',letterSpacing:-1},heading:{color:c.text,fontSize:19,fontWeight:'600',letterSpacing:-.3},card:{backgroundColor:c.surface,borderColor:c.line,borderWidth:1,borderRadius:12,padding:16,gap:12},row:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},input:{minHeight:46,color:c.text,backgroundColor:c.panel,borderWidth:1,borderColor:'#2e2e2e',borderRadius:8,paddingHorizontal:12,paddingVertical:10,fontSize:15},button:{minHeight:40,borderRadius:7,paddingHorizontal:14,paddingVertical:10,alignItems:'center',justifyContent:'center',borderWidth:1},label:{fontSize:13,color:c.muted,fontWeight:'500'},divider:{height:1,backgroundColor:c.line}
});
export const Txt=({children,muted=false}:React.PropsWithChildren<{muted?:boolean}>)=><Text style={muted?styles.muted:styles.text}>{children}</Text>;
export const H=({children}:React.PropsWithChildren)=><Text style={styles.heading}>{children}</Text>;
export const Card=({children,style,...props}:ViewProps)=><View {...props} style={[styles.card,style]}>{children}</View>;
export const Row=({children,style,...props}:ViewProps)=><View {...props} style={[styles.row,style]}>{children}</View>;
export function Button({label,onPress,primary=false,disabled=false,danger=false}:{label:string;onPress:()=>void;primary?:boolean;disabled?:boolean;danger?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button,{backgroundColor:primary?c.text:pressed?c.active:c.surface,borderColor:primary?c.text:c.line,opacity:disabled?.35:1}]}><Text style={{color:primary?c.bg:danger?c.danger:c.text,fontSize:13,fontWeight:'600'}}>{label}</Text></Pressable>;
}
export function Field({label,...props}:TextInputProps&{label:string}){return <View style={{gap:6}}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor="#707070" selectionColor="#d4d4d4" {...props} style={[styles.input,props.multiline?{minHeight:90,textAlignVertical:'top'}:{},props.style]}/></View>}
export function Choices<T extends string>({values,value,onChange,labels}:{values:readonly T[];value:T;onChange:(v:T)=>void;labels?:Partial<Record<T,string>>}){return <Row>{values.map(v=><Button key={v} label={labels?.[v]||v} primary={v===value} onPress={()=>onChange(v)}/>)}</Row>}
export function Empty({label}:{label:string}){return <Card><Txt muted>{label}</Txt></Card>}
export function Notice({error}:{error:string}){return error?<Text accessibilityRole="alert" style={{color:c.danger,fontSize:13,lineHeight:22}}>{error}</Text>:null}
export function useAction(){const [busy,setBusy]=useState(false),[error,setError]=useState('');const run=async(fn:()=>Promise<void>)=>{if(busy)return;setBusy(true);setError('');try{await fn();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};return {busy,error,run,setError}}
export const Loading=()=> <ActivityIndicator color={c.text} style={{margin:24}}/>;
