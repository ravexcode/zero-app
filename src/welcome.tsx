import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Image, Platform, Pressable, Text, View} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {c} from './ui';

const KEY='zero.welcome.v1';
const logo=require('../assets/mark.png');

async function readSeen(){
  try{
    if(Platform.OS==='web') return typeof localStorage!=='undefined' && localStorage.getItem(KEY)==='1';
    return (await SecureStore.getItemAsync(KEY))==='1';
  }catch{return false;}
}

async function writeSeen(){
  try{
    if(Platform.OS==='web'){ localStorage.setItem(KEY,'1'); return; }
    await SecureStore.setItemAsync(KEY, '1');
  }catch{}
}

export function WelcomeGate({children}:{children:React.ReactNode}){
  const [ready,setReady]=useState(false);
  const [show,setShow]=useState(false);
  const [reduce,setReduce]=useState(false);
  const opacity=useRef(new Animated.Value(0)).current;
  const rise=useRef(new Animated.Value(12)).current;
  const leave=useRef(new Animated.Value(1)).current;

  useEffect(()=>{
    let alive=true;
    void Promise.all([readSeen(), AccessibilityInfo.isReduceMotionEnabled()]).then(([seen,reduced])=>{
      if(!alive)return;
      setReduce(reduced);
      setShow(!seen);
      setReady(true);
    });
    return ()=>{alive=false;};
  },[]);

  useEffect(()=>{
    if(!show)return;
    if(reduce){ opacity.setValue(1); rise.setValue(0); }
    else Animated.parallel([
      Animated.timing(opacity,{toValue:1,duration:420,useNativeDriver:Platform.OS!=='web'}),
      Animated.timing(rise,{toValue:0,duration:520,useNativeDriver:Platform.OS!=='web'}),
    ]).start();
    const timer=setTimeout(()=>dismiss(), reduce?900:2400);
    return ()=>clearTimeout(timer);
  },[show,reduce]);

  const dismiss=()=>{
    void writeSeen();
    if(reduce){ setShow(false); return; }
    Animated.timing(leave,{toValue:0,duration:320,useNativeDriver:Platform.OS!=='web'}).start(()=>setShow(false));
  };

  if(!ready) return <View style={{flex:1,backgroundColor:c.bg}}/>;
  return <View style={{flex:1}}>
    {children}
    {show&&<Animated.View accessibilityRole="summary" accessibilityLabel="Welcome to RavexZero" style={{position:'absolute',top:0,right:0,bottom:0,left:0,backgroundColor:c.bg,alignItems:'center',justifyContent:'center',opacity:leave,zIndex:20}}>
      <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Continue" style={{alignItems:'center',gap:18,padding:24}}>
        <Animated.View style={{opacity,transform:[{translateY:rise}],alignItems:'center',gap:18}}>
          <Image source={logo} style={{width:56,height:40}} accessibilityIgnoresInvertColors/>
          <Text style={{color:c.text,fontSize:28,fontWeight:'600',letterSpacing:-0.6,textAlign:'center'}}>Welcome to RavexZero</Text>
          <Text style={{color:c.faint,fontSize:14}}>Your developer workspace.</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>}
  </View>;
}
