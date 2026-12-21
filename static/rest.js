export const defaultRest=45;

// Arm only live countdowns, never historical timestamps returned on load.
export function restTimer(onEnd){
  let armed=null;
  return (deadline,now)=>{
    if(!deadline||deadline>now){
      armed=deadline||null;
      return;
    }
    const ended=deadline===armed;
    armed=null;
    if(ended)onEnd();
  };
}

let audio;
// Safari requires Web Audio to start from a user gesture, before the API call.
export function prepareRestSound(){
  if(typeof navigator.vibrate==='function')return;
  try{
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    audio??=new Context();
    if(audio.state!=='running')audio.resume().catch(()=>{});
  }catch{ /* The visual alert still works when sound is blocked. */ }
}

export function signalRest(){
  if(navigator.vibrate?.([180,100,180]))return;
  if(audio?.state!=='running')return;
  for(const delay of [0,.23]){
    const tone=audio.createOscillator(),gain=audio.createGain();
    const start=audio.currentTime+delay;
    tone.frequency.value=880;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.13,start+.01);
    gain.gain.linearRampToValueAtTime(0,start+.16);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start+.17);
  }
}
