// The private device copy contains workout logs, never body measurements or photos.
const storageKey=user=>'yfit.private.v2.'+user;
export function readCopy(user){
  if(!user)return null;
  try{
    const saved=localStorage.getItem(storageKey(user));
    if(saved)return JSON.parse(saved);
    if(user==='yessin'){
      const old=localStorage.getItem('yfit.private.v1');
      if(old){localStorage.setItem(storageKey(user),old);localStorage.removeItem('yfit.private.v1');return JSON.parse(old)}
    }
    return null;
  }
  catch{return null}
}
export function clearCopy(user){
  localStorage.removeItem(storageKey(user));
  if(user==='yessin')localStorage.removeItem('yfit.private.v1');
}
export function writeCopy(config,data,pending){
  const copy={...data,notes:{},measurements:[],height:null};
  delete copy.token;
  localStorage.setItem(storageKey(config.username),JSON.stringify({config,data:copy,pending}));
}
export const canQueue = action=>['routine','start','set','finish','rest','run','cancel','cardio'].includes(action);
export function offlineResult(data, action, machines){
  const result=structuredClone(data);
  const {date,at,machine}=action;
  const d=result.days[date]??={entries:[],elapsed:0};
  const isCardio=machines[machine]?.[1]==='Cardio';
  const id=action.requestId;
  if(action.action==='routine'){
    if(date>data.today||!['warm','stretch','legs','hips','posterior','floor'].includes(action.kind)||!(action.seconds>=1&&action.seconds<=1800))return null;
    (d.routines??=[]).push({id,kind:action.kind,seconds:action.seconds});
    return result;
  }
  if(action.action!=='start'&&(!d.started||d.current!==machine))return null;
  switch(action.action){
    case 'start':
      if(date>data.today || Object.entries(result.days).some(([k,v])=>v.started&&k!==date))return null;
      d.current=machine;d.started=d.started||at;
      break;
    case 'finish':
      if(d.treadmill)return null;
      d.elapsed+=Math.max(0,Math.floor((at-d.started)/1000));
      d.started=d.restUntil=null;d.current='';
      break;
    case 'set':
      if(isCardio)return null;
      d.entries.push({id,machine,kg:action.kg,reps:action.reps,rest:action.rest});
      d.restUntil=at+action.rest*1000;
      break;
    case 'rest':d.restUntil=at+action.seconds*1000;break;
    case 'run':d.treadmill=d.treadmill||at;d.restUntil=null;break;
    case 'cancel':d.treadmill=null;break;
    case 'cardio':
      if(!isCardio||action.seconds<1||action.seconds>86400||action.km>500||
        (action.kcal!=null&&(!Number.isInteger(action.kcal)||action.kcal<0||action.kcal>10000)))return null;
      d.entries.push({id,machine,km:Number(action.km.toFixed(2)),speed:action.speed,slope:action.slope,seconds:action.seconds,
        ...(action.kcal==null?{}:{kcal:action.kcal})});
      d.treadmill=null;
      break;
    default:return null;
  }
  return result;
}
