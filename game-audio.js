/* Forest Flight audio — original soundtrack and cues, unlocked on player interaction. */
window.ForestAudio=(()=>{
 const cues={"flap": [0.0, 0.3727], "pickup": [0.5227, 0.936], "hit": [1.6087, 0.7841], "landing": [2.5428, 0.5647], "speed": [3.2575, 1.3077], "slow": [4.7151, 1.2195], "split": [6.0846, 0.8475], "merge": [7.0821, 1.0454], "win": [8.2775, 3.04], "retry": [11.4675, 2.0]};
 let enabled=true;try{enabled=localStorage.getItem('forest-audio')!=='off'}catch(e){}
 const music=new Audio('forest-music-v2.mp3');music.loop=true;music.preload='none';music.volume=.28;
 let ctx,buffer,loading,unlocked=false,playing=false,previous=null,lastFlap=0;
 let active=new Set(),pending=null;
 function button(){const b=document.getElementById('sound');if(b){b.textContent=enabled?'♪':'♪×';b.setAttribute('aria-label',enabled?'Выключить звук':'Включить звук');b.setAttribute('aria-pressed',String(enabled));b.title=enabled?'Звук включён':'Звук выключен';}}
 function stopMusic(){playing=false;music.pause()}
 function playMusic(){if(!enabled||!unlocked||playing||document.hidden)return;playing=true;music.play().catch(()=>{playing=false})}
 function stopFX(){for(const src of active)try{src.stop()}catch(e){}active.clear()}
 function unlock(){
  if(!enabled)return;unlocked=true;
  const C=window.AudioContext||window.webkitAudioContext;
  if(C&&!ctx)try{ctx=new C()}catch(e){}
  if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});if(!loading&&!buffer){
    loading=fetch('forest-effects-v2.mp3').then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>{buffer=b;if(pending){let p=pending;pending=null;if(Date.now()-p.at<500)fx(p.name)}}).catch(()=>{loading=null});
  }}
  // The first play() is performed synchronously inside a user gesture for mobile Safari.
  if(!previous||!previous.paused&&!previous.finished)playMusic();
 }
 function fx(name){
  if(!enabled||!unlocked||document.hidden||!ctx)return;
  if(!buffer){if(name!=='flap')pending={name,at:Date.now()};return}
  const cue=cues[name];if(!cue)return;
  const now=ctx.currentTime;if(name==='flap'){if(now-lastFlap<.15)return;lastFlap=now}
  try{
   const src=ctx.createBufferSource(),gain=ctx.createGain(),vol={flap:.24,landing:.42,hit:.56,pickup:.55,speed:.58,slow:.53,split:.55,merge:.55,win:.62,retry:.42}[name]||.45;
   src.buffer=buffer;src.connect(gain);gain.connect(ctx.destination);
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(vol,now+.012);gain.gain.setValueAtTime(vol,now+Math.max(.015,cue[1]-.045));gain.gain.linearRampToValueAtTime(0,now+cue[1]);
   active.add(src);src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect()};src.start(now,cue[0],cue[1]);
  }catch(e){}
 }
 function sync(state){
  if(!state.started||state.paused||state.finished||document.hidden)stopMusic();else playMusic();
  if(previous&&previous.level===state.level&&state.started){
   if(state.hp<previous.hp)fx('hit');
   if(state.mode==='landing'&&previous.mode!=='landing')fx('landing');
   if(state.finished&&!previous.finished)fx(state.dead?'retry':'win');
   if(state.paused&&!previous.paused){stopFX();pending=null}
  }
  previous={...state};
 }
 function reset(){previous=null;pending=null;stopMusic();stopFX();music.currentTime=0}
 function toggle(){enabled=!enabled;try{localStorage.setItem('forest-audio',enabled?'on':'off')}catch(e){}button();if(enabled){unlock();if(previous&&(!previous.started||previous.paused||previous.finished))stopMusic()}else{stopMusic();stopFX();pending=null}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMusic();stopFX()}});
 button();
 return {unlock,fx,sync,reset,toggle};
})();
