import {t} from './i18n.js';
import {icon} from './icons.js';

export function seriesFor(data, machine, cardio, extra=false) {
  return Object.keys(data.days).sort().flatMap(date=>{
    const sets = data.days[date].entries.filter(e=>e.machine===machine);
    if(!sets.length)return [];
    const value = extra ? sets.reduce((sum,e)=>sum+(cardio?e.seconds/60:e.kg*e.reps),0)
      : cardio ? sets.reduce((sum,e)=>sum+e.km,0) : Math.max(...sets.map(e=>e.kg));
    return [{date,value:Number(value.toFixed(2))}];
  });
}
const round = value=>Number(value.toFixed(2));
export function graph(points, unit, label, title, {timeline=false,deltaUnit=unit}={}) {
  if(!points.length)return `<p class="muted chart-empty">${t('Aucune mesure pour le moment.')}</p>`;
  const recent = timeline ? points : points.slice(-15);
  const values = recent.map(p=>p.value);
  const min = Math.min(...values), max = Math.max(...values);
  const first = recent[0], last = recent.at(-1), change=round(last.value-first.value);
  const delta = change>0?'+'+change:change;
  const xy = recent.map((p,i)=>({
    x:recent.length===1 ? 160 : 10+300*(timeline?(Date.parse(p.date)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date)):i/(recent.length-1)),
    y:max===min ? 56 : 94-(p.value-min)*76/(max-min)
  }));
  const path = xy.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
  const pointList=recent.slice().reverse().map(p=>`<div class="row"><small>${label(p.date,{day:'numeric',month:'short',year:'numeric'})}</small><b>${p.value} ${unit}</b></div>`).join('');
  return `<div class="chart">
    <div class="row"><div><small>${title}</small><b class="reading">${last.value} ${unit}</b></div>
      ${recent.length>1?`<span class="delta">${delta} ${deltaUnit}</span>`:''}</div>
    <svg viewBox="0 0 320 110" role="img" aria-label="${title}">
      <path d="M5 18H315 M5 56H315 M5 94H315" stroke="currentColor" opacity=".16" stroke-dasharray="3 4"/>
      <path d="${path} L${xy.at(-1).x} 106 H${xy[0].x}Z" fill="currentColor" opacity=".08"/>
      <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
      ${xy.map(({x,y},i)=>`<circle cx="${x}" cy="${y}" r="${i===xy.length-1?5:3.5}" fill="currentColor"><title>${label(recent[i].date)} · ${values[i]} ${unit}</title></circle>`).join('')}
    </svg>
    <div class="row"><small>${label(first.date,{day:'numeric',month:'short'})}</small>${recent.length>1?`<small>${label(last.date,{day:'numeric',month:'short'})}</small>`:''}</div>
    <details><summary>${t('Voir les valeurs')} (${recent.length})</summary>${pointList}</details>
  </div>`;
}

export function badges(days) {
  const logged=Object.values(days).filter(d=>d.entries.length||d.routines?.length);
  const all=logged.flatMap(d=>d.entries);
  const sets=all.filter(e=>e.reps).length;
  const km=round(all.reduce((sum,e)=>sum+(e.km||0),0));
  return [[1,logged.length,'Première séance','bolt'],[10,logged.length,'10 séances','calendar'],
    [100,sets,'100 séries','machines'],[25,km,'25 km cardio','bars']].map(([target,value,name,symbol])=>
      `<div class="badge ${value>=target?'earned':''}">${icon(value>=target?'check':symbol,21)}<span>${t(name)}<small>${value>=target?t('Obtenu'):value+' / '+target}</small></span></div>`
    ).join('');
}

export function exportLog(data, machines) {
  const rows=[['date','id','machine','range','muscle','kg','reps','rest_s','cardio_s','speed_kmh','incline_pct','distance_km','calories_kcal','routine_s']];
  for(const date of Object.keys(data.days).sort()){
    for(const entry of data.days[date].entries){
      const [name,muscle,range]=machines[entry.machine];
      rows.push([date,entry.id,name,range,muscle,entry.kg,entry.reps,entry.rest,
        entry.seconds,entry.speed,entry.slope,entry.km,entry.kcal,null]);
    }
    for(const r of data.days[date].routines||[]){
      rows.push([date,r.id,r.kind,'routine',null,null,null,null,null,null,null,null,null,r.seconds]);
    }
  }
  const cell=value=>{
    const safe=typeof value==='string' && /^[\s]*[=+@-]/.test(value)?"'"+value:value;
    return '"'+String(safe??'').replaceAll('"','""')+'"';
  };
  const csv=rows.map(row=>row.map(cell).join(',')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  link.download='YFit-'+data.today+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

export function suggestedWeek(goal, days, off=Array(7).fill('rest'), weekIndex=0) {
  const splits={
    muscle:['push','pull','legs','shoulders'],
    balanced:['full','pull','legs','push'],
    endurance:['cardio','full','legs','core']
  };
  const order=splits[goal];
  const sorted=[...days].sort((a,b)=>a-b);
  return Array.from({length:7},(_,i)=>sorted.includes(i)?
    order[(weekIndex*sorted.length+sorted.indexOf(i))%order.length]:off[i]||'rest');
}

export function planForCycle(cycle,date){
  if(date<cycle.start)return null;
  const weekday=(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;
  const weekIndex=Math.floor((Date.parse(date)-Date.parse(cycle.monday))/604800000);
  return suggestedWeek(cycle.goal,cycle.days,cycle.off,weekIndex)[weekday];
}

export function postponedSource(date,basePlan,skipped){
  const plan=basePlan(date);
  if(['rest','run','stretch'].includes(plan))return date;
  const first=skipped.filter(k=>k<date).sort()[0];
  if(!first)return date;
  const planned=[];
  let actual=0;
  for(let time=Date.parse(first);time<=Date.parse(date);time+=86400000){
    const day=new Date(time).toISOString().slice(0,10),kind=basePlan(day);
    if(['rest','run','stretch'].includes(kind))continue;
    planned.push(day);
    if(!skipped.includes(day))actual++;
  }
  return planned[actual-1]||date;
}
export const postponedPlan=(date,basePlan,skipped)=>basePlan(postponedSource(date,basePlan,skipped));
