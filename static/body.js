import {t} from './i18n.js';
import {icon} from './icons.js';
import {graph} from './progress.js';

const dayMs=86400000;
const iso=date=>new Date(date).toISOString().slice(0,10);
export const shiftDays=(date,n)=>iso(Date.parse(date)+n*dayMs);
export function shiftMonth(month,n){
  const [year,m]=month.split('-').map(Number);
  return iso(Date.UTC(year,m-1+n,1)).slice(0,7);
}

export function period(today,mode,month){
  if(mode==='month'){
    return {start:month+'-01',end:month===today.slice(0,7)?today:shiftDays(shiftMonth(month,1)+'-01',-1)};
  }
  return {start:shiftDays(today,-Number(mode)),end:today};
}

const metrics={kg:['Poids','kg'],muscle:['Muscle','kg'],fat:['Masse grasse','%']};
export function readings(items,metric,range,monthly){
  const valid=items.filter(e=>Number.isFinite(e[metric])&&e.date<=range.end);
  const values=valid.filter(e=>e.date>=range.start);
  // One reading a month is enough for comparison with the preceding month.
  if(monthly&&values.length){
    const baseline=valid.filter(e=>e.date<range.start).at(-1);
    if(baseline&&baseline.date.startsWith(shiftMonth(range.start.slice(0,7),-1)))values.unshift(baseline);
  }
  return values.map(e=>({date:e.date,value:e[metric]}));
}

export function followUp(items){
  const dates=items.filter(e=>Object.keys(metrics).some(field=>Number.isFinite(e[field]))).map(e=>e.date);
  if(!dates.length)return null;
  const first=dates[0],last=dates.at(-1);
  for(const days of [15,30]){
    const target=shiftDays(first,days);
    if(last<target)return target;
  }
  const month=shiftMonth(last.slice(0,7),1);
  return month+'-'+String(Math.min(Number(shiftDays(first,30).slice(8)),Number(shiftDays(shiftMonth(month,1)+'-01',-1).slice(8)))).padStart(2,'0');
}

export function profileCard(data,label,btn){
  const last=data.measurements.filter(e=>e.kg!=null).at(-1);
  const next=followUp(data.measurements);
  return `<div class="profile-card">
    <div class="row"><h2>${t('Mon profil')}</h2>${btn('measure:'+data.today,icon('edit',16)+t('Modifier'),'link')}</div>
    <div class="profile-values">
      <div><small>${t('Taille')}</small><strong>${data.height?data.height+' cm':'—'}</strong></div>
      <div><small>${t('Dernier poids')}</small><strong>${last?last.kg+' kg':'—'}</strong></div>
    </div>
    ${last?`<small>${label(last.date,{day:'numeric',month:'long',year:'numeric'})}</small>`:''}
    ${next?btn('measure:'+data.today,icon('calendar',16)+(next<=data.today?t('Actualiser mes mesures'):t('Prochaine mesure')+' · '+label(next,{day:'numeric',month:'short'})),'link'):''}
    ${btn('body-report',icon('progress')+t('Mes bilans'),'primary')}
  </div>`;
}

const signed=value=>(value>0?'+':'')+Number(value.toFixed(2));
export function report(data,mode,month,field,label,btn){
  const range=period(data.today,mode,month);
  const monthly=mode==='month';
  const date=d=>label(d,{day:'numeric',month:'short',year:'numeric'});
  const series=Object.fromEntries(Object.keys(metrics).map(k=>[k,readings(data.measurements,k,range,monthly)]));
  const values=series[field];
  const cards=Object.entries(metrics).map(([k,[name,unit]])=>{
    const list=series[k],last=list.at(-1);
    const diff=list.length>1?signed(last.value-list[0].value)+' '+(k==='fat'?'pt':unit):'—';
    return `<button data-go="body-field:${k}" aria-pressed="${field===k}">
      <small>${t(name)}</small><b>${last?last.value:'—'} <span>${unit}</span></b><small>${diff}</small></button>`;
  }).join('');
  const dates=Object.keys(data.days).filter(k=>k>=range.start&&k<=range.end);
  const workouts=dates.map(k=>data.days[k]).filter(d=>d.entries.length||d.routines?.length||d.elapsed);
  const entries=workouts.flatMap(d=>d.entries);
  const volume=entries.reduce((n,e)=>n+(e.kg||0)*(e.reps||0),0);
  const distance=entries.reduce((n,e)=>n+(e.km||0),0);
  return `<section class="panel insight body-report">
    <div class="row"><h2>${t('Mes bilans')}</h2>${btn('measure:'+data.today,icon('plus',17)+t('Mesures'),'link')}</div>
    <div class="periods">${['15','30','month'].map(v=>`<button data-go="period:${v}" aria-pressed="${mode===v}">${t(v==='month'?'Par mois':v+' jours')}</button>`).join('')}</div>
    ${monthly?`<div class="row report-month">${btn('report-month:-1',icon('prev'),'square',t('Mois précédent'))}
      <strong class="cap">${label(range.start,{month:'long',year:'numeric'})}</strong>
      <button class="square" data-go="report-month:1" aria-label="${t('Mois suivant')}" ${month>=data.today.slice(0,7)?'disabled':''}>${icon('next')}</button></div>`:
      `<small class="range-date">${date(range.start)} – ${date(range.end)}</small>`}
    <div class="body-cards">${cards}</div>
    ${graph(values,metrics[field][1],label,t(metrics[field][0]),{timeline:true,deltaUnit:field==='fat'?'pt':'kg'})}
    ${values.length===1?`<small>${t('Deux mesures sont nécessaires pour comparer.')}</small>`:''}
    ${monthly&&Object.values(series).some(list=>list[0]?.date<range.start)?`<small>${t('Le bilan inclut la dernière mesure du mois précédent comme point de départ.')}</small>`:''}
    ${field==='muscle'?`<p class="muted muscle-help">${t('La variation compare tes mesures de muscle en kg. Le poids seul ne suffit pas.')}</p>`:''}
    <div class="body-totals">
      <div><strong>${workouts.length}</strong><small>${t('Séances')}</small></div>
      <div><strong>${Number(volume.toFixed(2))} kg</strong><small>${t('Volume soulevé')}</small></div>
      <div><strong>${Number(distance.toFixed(2))} km</strong><small>Cardio</small></div>
    </div></section>`;
}
