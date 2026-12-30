/* Forest Flight audio — independent music, forest ambience and feather Foley. */
window.ForestAudio=(()=>{
 const cues={"pickup":[.5227,.936],"hit":[1.6087,.7841],"landing":[2.5428,.5647],"speed":[3.2575,1.3077],"slow":[4.7151,1.2195],"split":[6.0846,.8475],"merge":[7.0821,1.0454],"win":[8.2775,3.04],"retry":[11.4675,2]};
 const wingCues=[[0.0, 0.27], [0.42, 0.27], [0.84, 0.27], [1.26, 0.27], [1.68, 0.32]];
 let enabled=true;try{enabled=localStorage.getItem('forest-audio')!=='off'}catch(e){}
 const music=new Audio('forest-music-v2.mp3'),forest=new Audio('forest-nature-v3.mp3');
 for(const a of [music,forest]){a.loop=true;a.preload='none'}
 music.volume=.18;forest.volume=.44;
 let ctx,buffer,wingBuffer,loading,wingLoading,unlocked=false,playing=false,previous=null,wingIndex=0;
 let active=new Set(),pending=null,wingFrames=new Map();
 function button(){const b=document.getElementById('sound');if(b){b.textContent=enabled?'♪':'♪×';b.setAttribute('aria-label',enabled?'Выключить звук':'Включить звук');b.setAttribute('aria-pressed',String(enabled));b.title=enabled?'Звук включён':'Звук выключен';}}
 function stopMusic(){playing=false;music.pause();forest.pause()}
 function playMusic(){if(!enabled||!unlocked||playing||document.hidden)return;playing=true;music.play().catch(()=>{});forest.play().catch(()=>{});}
 function stopFX(){for(const src of active)try{src.stop()}catch(e){}active.clear()}
 function loadAudio(url){return fetch(url).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b))}
 function unlock(){
  if(!enabled)return;unlocked=true;
  const C=window.AudioContext||window.webkitAudioContext;
  if(C&&!ctx)try{ctx=new C()}catch(e){}
  if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});
   if(!loading&&!buffer)loading=loadAudio('forest-effects-v2.mp3').then(b=>{buffer=b;if(pending){let p=pending;pending=null;if(Date.now()-p.at<500)fx(p.name)}}).catch(()=>{loading=null});
   if(!wingLoading&&!wingBuffer)wingLoading=loadAudio('forest-wings-v3.mp3').then(b=>{wingBuffer=b}).catch(()=>{wingLoading=null});
  }
  // Start both media tracks within the same player gesture for mobile autoplay policies.
  if(!previous||!previous.paused&&!previous.finished)playMusic();
 }
 function cuePlay(buf,cue,vol,rate=1){
  if(!enabled||!unlocked||document.hidden||!ctx||!buf||!cue)return;
  try{
   const now=ctx.currentTime,src=ctx.createBufferSource(),gain=ctx.createGain(),duration=cue[1]/rate;
   src.buffer=buf;src.playbackRate.value=rate;src.connect(gain);gain.connect(ctx.destination);
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(vol,now+.012);gain.gain.setValueAtTime(vol,now+Math.max(.015,duration-.035));gain.gain.linearRampToValueAtTime(0,now+duration);
   active.add(src);src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect()};src.start(now,cue[0],cue[1]);
  }catch(e){}
 }
 function fx(name){
  if(!enabled||!unlocked||document.hidden||!ctx||!cues[name])return;
  if(!buffer){pending={name,at:Date.now()};return}
  cuePlay(buffer,cues[name],{landing:.42,hit:.56,pickup:.55,speed:.58,slow:.53,split:.55,merge:.55,win:.62,retry:.42}[name]||.45);
 }
 function feather(bird,count){
  if(!wingBuffer||!wingCues.length)return;
  const size=Math.max(.4,Math.min(1.7,bird.size||1));
  // The flock has quieter individual wings, rather than five times the volume.
  const vol=(count>1?.23:.49)*Math.sqrt(size)*Math.max(0,Math.min(1,bird.alpha??1));
  cuePlay(wingBuffer,wingCues[wingIndex++%wingCues.length],vol,Math.max(.84,Math.min(1.18,1.03/Math.sqrt(size))));
 }
 function syncWings(state){
  const current=new Map(),birds=state.wings||[];
  for(const bird of birds){
   if(bird.alpha<.2)continue;
   const before=wingFrames.get(bird.id);
   current.set(bird.id,{mode:bird.mode,frame:bird.frame});
   // The downstroke begins on frame 11 of the approved 17-frame flight cycle.
   // Detect crossings, not taps, so every visible beat makes exactly one sound.
   if(bird.mode==='flight'&&before?.mode==='flight'){
    const progress=(bird.frame-before.frame+17)%17,until=(11-before.frame+17)%17;
    if(until>0&&until<=progress)feather(bird,birds.length);
   }else if(bird.mode==='takeoff'&&before?.mode==='takeoff'&&before.frame<18&&bird.frame>=18)feather(bird,birds.length);
  }
  wingFrames=current;
 }
 function sync(state){
  const running=state.started&&!state.paused&&!state.finished&&!document.hidden;
  if(!running)stopMusic();else playMusic();
  if(previous&&previous.level===state.level&&state.started){
   if(state.hp<previous.hp)fx('hit');
   if(state.mode==='landing'&&previous.mode!=='landing')fx('landing');
   if(state.finished&&!previous.finished)fx(state.dead?'retry':'win');
   if(state.paused&&!previous.paused){stopFX();pending=null}
  }
  if(running&&enabled)syncWings(state);else wingFrames.clear();
  previous={...state};
 }
 function reset(){previous=null;pending=null;wingFrames.clear();stopMusic();stopFX();music.currentTime=0;forest.currentTime=0}
 function toggle(){enabled=!enabled;try{localStorage.setItem('forest-audio',enabled?'on':'off')}catch(e){}button();if(enabled){unlock();if(previous&&(!previous.started||previous.paused||previous.finished))stopMusic()}else{stopMusic();stopFX();pending=null;wingFrames.clear()}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMusic();stopFX();wingFrames.clear()}});
 button();
 return {unlock,fx,sync,reset,toggle};
})();
