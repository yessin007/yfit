import {defaultRest,restTimer,prepareRestSound,signalRest} from './rest.js';
import {report,profileCard,shiftMonth,followUp} from './body.js';
import {demonstration} from './exercise-view.js';
import {bodies,musclePicker} from './anatomy.js';
import {collections,workouts,stretches,warmFor,matchWorkout,workoutFlow} from './workouts.js';
import {routinePicker,runRoutine,names,routineInfo,routineDemo} from './routines.js';
import {badges,graph,seriesFor,exportLog,suggestedWeek,planForCycle,postponedPlan,postponedSource} from './progress.js';
import {t,language,dateLabel,settings} from './i18n.js';
import {icon} from './icons.js';
const $ = selector => document.querySelector(selector);
const app = $('#app'), modal = $('#modal');
modal.addEventListener("close",()=>{if(!modal.open)modal.replaceChildren()});
import {readCopy,writeCopy,clearCopy,canQueue,offlineResult} from './offline.js';
const fallback=$('#offline-shell');
const onlineConfig=fallback?null:JSON.parse($('#config').textContent);
let currentUsername='';
try{currentUsername=fallback?localStorage.getItem('yfit.active-user')||'':onlineConfig.username||''}catch{}
const device=readCopy(currentUsername);
if(!fallback)try{localStorage.setItem('yfit.active-user',currentUsername)}catch{}
if(fallback&&!device){
  app.innerHTML=`<div class="empty"><h2>${t('Connexion requise.')}</h2><button class="primary">${t('Réessayer')}</button></div>`;
  app.querySelector('button').onclick=()=>location.reload();
  window.addEventListener('online',()=>location.reload());
} else {
  startApp();
}
function startApp(){
const cached=fallback||device?.pending?.length;
const {machines,plans,week,local,gym,username=currentUsername}=fallback?device.config:onlineConfig;
document.querySelector('.profile-name').textContent=username;
document.querySelector('.avatar').textContent=username.slice(0,1).toUpperCase();
const gymIds=new Set(gym?.ids);
const inGym=m=>gymIds.has(m);
const gymFirst=(a,b)=>Number(inGym(b))-Number(inGym(a));
let data=cached?device.data:JSON.parse($('#data').textContent);
let offset=cached?0:data.now-Date.now();
if(cached)data.today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date());
let selected=data.today;
let monthExpanded=matchMedia('(min-width:761px)').matches;
let reportMode='month',reportMonth=data.today.slice(0,7),bodyField='kg';
let focusMachine='',progressTab='lifts',photoDates=[];
let page = 'calendar', busy = false, filter = [], term = '', draft, noticeTimeout;
let updateAvailable=false;
let focusMode=matchMedia('(max-width:760px)').matches;
try{const mode=localStorage.getItem('yfit.focus-mode.v1');if(mode!==null)focusMode=mode==='1'}catch{}
const currentTime = () => Date.now()+offset;
const pad = n => String(n).padStart(2,'0');
const key = dt => `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}`;
const asDate = k => new Date(k+'T12:00:00');
const label = (k,options={weekday:'long',day:'numeric',month:'long'}) => dateLabel(asDate(k),options);
const day = (k=selected) => data.days[k] || {entries:[],elapsed:0};
const active = () => Object.keys(data.days).find(k=>day(k).started);
const elapsed = d => d.elapsed+(d.started?Math.max(0,Math.floor((currentTime()-d.started)/1000)):0);
const routines = k=>day(k).routines||[];
const loggedDay = k=>day(k).entries.length||routines(k).length;
const totalTime = k=>elapsed(day(k))+routines(k).reduce((sum,r)=>sum+r.seconds,0);
const duration = n => (n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60);
const shortTime = n => n<60?n+' s':(n>=3600?Math.floor(n/3600)+' h ':'')+Math.floor(n/60)%60+' min';
const baseGroup = k => {
  const cycle=(data.cycles||[]).filter(c=>c.start<=k).at(-1);
  const fromCycle=cycle&&planForCycle(cycle,k);
  const weekday = asDate(k).getDay();
  const start = Object.keys(data.schedule).sort().reverse().find(s=>s<=k && asDate(s).getDay()===weekday);
  const planned=fromCycle || data.schedule[start] || week[(weekday+6)%7];
  return day(k).postponed&&day(k).machines?.length&&['rest','run','stretch'].includes(planned)?'full':planned;
};
const skippedFor = k => {
  const cycle=(data.cycles||[]).filter(c=>c.start<=k).at(-1);
  return Object.keys(data.days).filter(s=>data.days[s].postponed&&s<k&&(!cycle||s>=cycle.start));
};
const group = k => {
  if(day(k).plan)return day(k).plan;
  return postponedPlan(k,baseGroup,skippedFor(k));
};
const program = () => {
  if(day().postponed)return [];
  const source=postponedSource(selected,baseGroup,skippedFor(selected));
  return day().machines || (source!==selected&&day(source).postponed?day(source).machines:null) || plans[group(selected)][3];
};
const warmup = (ids,plan=group(selected)) => warmFor(plan,ids.map(id=>machines[id][1]));
const records = (m,k=selected) => day(k).entries.filter(e=>e.machine===m);
const previous = m => {
  const k = Object.keys(data.days).sort().reverse().find(d=>d<selected && records(m,d).length);
  return k && {date:k,entry:records(m,k).at(-1)};
};
const summary = e => cardio(e.machine)?`${duration(e.seconds)} · ${e.km} km${e.kcal==null?'':' · '+e.kcal+' kcal'}`:`${e.kg} kg × ${e.reps}`;
const btn = (go,html,cls='',aria='') => `<button type="button" class="${cls}" data-go="${go}" ${aria?`aria-label="${aria}"`:''}>${html}</button>`;
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const cardio = m => machines[m][1]==='Cardio';
const treadmill = m => ['runner','personal_run','artis_run','skill_skillrun','excite_run_connect','skill_skillmill'].includes(m);
const model = m => m==='runner'?t('Tapis de course'):escape(machines[m][0]);
const series = m => machines[m][2];
function family(m){
  const name=series(m);
  if(gym?.exercises.includes(m)||name.startsWith('Hammer Strength')||name==='Life Fitness'||name==='Perso')return t(name);
  return 'Technogym · '+name;
}
const gymCatalogueImage={
  rope_pushdown:'hs_dual_adjustable_pulley',
  parallel_dips:'select_assist_dip_chin',
  dumbbell_curl:'pure_adjustable_bench',
  hammer_v_squat:'hammer_reverse_v_squat',
  smith_squat:'personal_power'
};
function pic(m,cls='thumb'){
  const src=m.startsWith('mine_')?'/photos/'+m.slice(5)+'/':'/static/machines/'+(gymCatalogueImage[m]||m)+'.webp';
  return `<img class="${cls}" src="${src}" alt="${model(m)}" loading="${cls==='large'?'eager':'lazy'}">`;
}
const dot = p => `<i class="dot" style="--tint:${plans[p][2]}"></i>`;
const plural = (n,word) => `${n} ${t(word+(n===1?'':'s'))}`;
function notice(message){
  clearTimeout(noticeTimeout);
  if(modal.open){
    let status=modal.querySelector('.sheet-status');
    if(!status){
      status=document.createElement('p');
      status.className='sheet-status';status.setAttribute('role','status');
      modal.append(status);
    }
    status.textContent=message;
    noticeTimeout=setTimeout(()=>status.remove(),4200);
    return;
  }
  $('#notice').textContent=message;
  $('#notice').hidden=false;
  noticeTimeout=setTimeout(()=>$('#notice').hidden=true,4200);
}
function show(title,html){
  modal.innerHTML=`<div class="row"><h2 id="modal-title">${title}</h2>${btn('close',icon('close'),'square',t('Fermer'))}</div>${html}`;
  modal.scrollTop=0;
  if(!modal.open)modal.showModal();
}
let pending=device?.pending||[],offlineEnabled=Boolean(device),syncError='';
const config={machines,plans,week,local,gym,username};
function remember(){
  if(!offlineEnabled)return;
  try{writeCopy({...config,machines},data,pending)}
  catch{notice(t('Stockage local indisponible.'));offlineEnabled=false}
}
function syncStatus(){
  const target=$('#sync');
  target.hidden=!pending.length && navigator.onLine && !syncError;
  target.dataset.state=pending.length?'pending':navigator.onLine?'error':'offline';
  target.innerHTML=icon(pending.length?'rotate':'download',16)+
    `<span>${pending.length?pending.length+' '+t(pending.length===1?'saisie à synchroniser':'saisies à synchroniser'):syncError?t(syncError):t('Hors ligne')}</span>`+
    (pending.length?icon('next',16):'');
}
async function send(command){
  const res=await fetch('/api/',command?{
    method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':$('#logout input').value},
    body:JSON.stringify(command)
  }:{cache:'no-store'});
  if([401,403].includes(res.status)){location.reload();throw new Error('Auth')}
  const snapshot=await res.json();
  if(!res.ok){syncError=snapshot.error;return null}
  return snapshot;
}
async function reconnect(){
  if(busy||!navigator.onLine)return;
  busy=true;
  try{
    let snapshot=await send();
    if(!snapshot)return;
    $('#logout input').value=snapshot.token;
    for(const action of pending){
      snapshot=await send(action);
      if(!snapshot)return;
    }
    const synced=pending.length;
    pending=[];syncError='';
    data=snapshot;offset=data.now-Date.now();
    remember();
    if($('#offline-shell')){location.replace('/');return}
    if(page==='work' && !day().started)page='history';
    if(page==='work' && day().current!==draft?.machine)initDraft();
    render();
    if(synced)notice(t('Séance synchronisée.'));
  }catch{syncError='Connexion requise.'}
  finally{busy=false;syncStatus()}
}
async function request(action,payload={}){
  if(busy)return false;
  busy=true;
  const command={date:selected,action,...payload};
  const queueable=offlineEnabled&&canQueue(action);
  if(queueable){
    command.at=currentTime();
    command.machine=payload.machine||day().current;
    command.requestId=crypto.randomUUID();
  }
  try{
    if(navigator.onLine&&!pending.length){
      try{
        const result=await send(command);
        if(!result){notice(t(syncError));syncError='';return false}
        data=result;offset=data.now-Date.now();syncError='';
        remember();return true;
      }catch(error){if(!queueable||error.message==='Auth')throw error}
    }
    if(!queueable){notice(t('Connexion requise.'));return false}
    const result=offlineResult(data,command,machines);
    if(!result){notice(t('Valeur incorrecte. Vérifie les champs.'));return false}
    const queue=[...pending,command];
    writeCopy({...config,machines},result,queue);
    data=result;pending=queue;
    return true;
  }catch{
    notice(t('Connexion interrompue. Vérifie le journal avant de réessayer.'));
    return false;
  }finally{busy=false;syncStatus()}
}
function offlineSettings(){
  show(t('Hors ligne et brouillon'),`<p>${t('Le mode hors ligne conserve une copie du journal sur cet appareil, sans poids corporel ni photos personnelles.')}</p>
    <p class="muted">${t('Utilise uniquement ton appareil privé.')}</p>
    ${pending.length?btn('sync',t('Synchroniser'),'primary'):btn('enable-offline',t(offlineEnabled?'Désactiver et effacer la copie':'Activer sur cet appareil'),'primary')}
    <div class="draft-setting"><strong>${t('Garder ma saisie inachevée')}</strong><small>${t('Sur cet appareil privé, même après fermeture de l’application.')}</small>
      ${btn('draft-persist',t(draftPrivateEnabled?'Désactiver':'Activer'),'secondary')}</div>`);
}
function startSync(){
  if(!pending.length)remember();
  syncStatus();
  window.addEventListener('online',reconnect);
  window.addEventListener('offline',syncStatus);
  $('#logout').addEventListener('submit',e=>{
    if(pending.length){e.preventDefault();notice(t('En attente de synchronisation'));return}
    clearCopy(username);clearDraft();
    try{localStorage.removeItem('yfit.active-user')}catch{}
  });
  if(navigator.onLine&&(pending.length||$('#offline-shell')))reconnect();
  setInterval(()=>{if(pending.length&&!syncError&&navigator.onLine)reconnect()},30000);
}

const tabs = {calendar:'Calendrier',machines:'Machines',history:'Journal',progress:'Progrès'};
function render(scroll=false){
  document.body.classList.toggle('training',page==='work');
  $('nav').setAttribute('aria-label',t('Navigation principale'));
  $('.brand').setAttribute('aria-label',t('YFit, accueil'));
  $('nav').innerHTML=Object.entries(tabs).map(([v,name])=>btn(v,icon(v)+t(name),page===v?'active':'')).join('');
  $('nav .active')?.setAttribute('aria-current','page');
  const live=active();
  let resume='';
  if(live && page!=='work' && !(page==='calendar' && live===selected)){
    resume=btn('resume',`<i class="dot live"></i>${t("Séance en cours")} <b data-clock></b>${icon('arrow',18)}`,'resume');
  }
  app.innerHTML=resume+({calendar:dashboard,machines:catalog,history:journal,progress,work:workout}[page]());
  if(page==='machines')$('#search').value=term;
  tick();
  if(page==='work')$('#app-update')?.remove();else offerUpdate();
  if(scroll)window.scrollTo(0,0);
}
function weekDates(){
  const first=asDate(selected);
  first.setDate(first.getDate()-(first.getDay()+6)%7);
  return Array.from({length:7},(_,i)=>key(new Date(first.getFullYear(),first.getMonth(),first.getDate()+i)));
}
function month(){
  const dt=asDate(selected),y=dt.getFullYear(),m=dt.getMonth(),first=new Date(y,m,1);
  const title=label(selected,{month:'long',year:'numeric'});
  const dates=monthExpanded?Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>key(new Date(y,m,i+1))):weekDates();
  let cells=({fr:['L','M','M','J','V','S','D'],en:['M','T','W','T','F','S','S'],tn:['Th','Tl','Ar','Kh','J','S','A']})[language()].map(n=>`<span>${n}</span>`).join('');
  if(monthExpanded)cells+='<div></div>'.repeat((first.getDay()+6)%7);
  for(const k of dates){
    const p=group(k),logged=loggedDay(k);
    cells+=`<button data-go="date:${k}" aria-pressed="${k===selected}" aria-label="${label(k)}, ${t(plans[p][0])}${logged?', '+t('activité enregistrée'):''}" class="${k===data.today?'today':''}">
    <span>${Number(k.slice(-2))}${logged?icon('check',12):dot(p)}</span></button>`;
  }
  const jump=monthExpanded?'month':'week-jump';
  return `<section class="panel month">
  <div class="row"><button class="calendar-title" data-go="calendar-size" aria-expanded="${monthExpanded}"
    aria-label="${title} · ${t(monthExpanded?'Voir la semaine':'Voir le mois')}"><span class="cap">${title}</span>${icon('down',16)}</button>
  <div class="flex">
    ${selected!==data.today?btn('today',t('Aujourd’hui'),'link today-link'):''}
    ${btn(jump+':-1',icon('prev'),'square',t(monthExpanded?'Mois précédent':'Semaine précédente'))}
    ${btn(jump+':1',icon('next'),'square',t(monthExpanded?'Mois suivant':'Semaine suivante'))}
  </div></div>
  <div class="days">${cells}</div>
  ${monthExpanded?`<div class="legend">${Object.entries(plans).map(([p,v])=>`<span>${dot(p)}${t(v[1])}</span>`).join('')}</div>`:''}
  </section>`;
}
function stats(){
  const dates=weekDates();
  const done=dates.filter(loggedDay),goal=dates.filter(d=>!['rest','run','stretch'].includes(group(d))||day(d).machines).length;
  const sets=dates.flatMap(k=>day(k).entries).filter(e=>!cardio(e.machine)).length;
  const seconds=dates.reduce((s,k)=>s+totalTime(k),0);
  const next=followUp(data.measurements);
  const lastMonth=shiftMonth(data.today.slice(0,7),-1);
  const hasReport=data.measurements.some(m=>m.date.startsWith(lastMonth));
  return `<section class="panel stats">
    <div class="row"><h2>${dates.includes(data.today)?t('Cette semaine'):t('Semaine du')+' '+label(dates[0],{day:'numeric',month:'short'})}</h2>${btn('progress',icon('bars'),'link',t('Progrès'))}</div>
    <div class="numbers"><div><b>${done.length}<small> / ${goal}</small></b>${t("Séances")}</div><div><b>${sets}</b>${t("Séries")}</div><div><b>${Math.floor(seconds/60)}<small> min</small></b>${t("Durée")}</div></div>
    <div class="segments">${dates.map(d=>`<i class="${done.includes(d)?'filled':['rest','run','stretch'].includes(group(d))?'off':''}"></i>`).join('')}</div>
    ${page==='calendar'&&dates.includes(data.today)?`
      ${next&&next<=data.today?btn('measure:'+data.today,icon('calendar',16)+t('Actualiser mes mesures'),'link report-link'):''}
      ${hasReport?btn('body-report:'+lastMonth,icon('progress',16)+t('Bilan')+' · '+label(lastMonth+'-01',{month:'long'}),'link report-link'):''}`:''}
  </section>`;
}
function exercise(m){
  const entries=records(m),last=entries.at(-1),past=previous(m);
  const hint=last?summary(last):past?t('Dernier')+' · '+summary(past.entry):cardio(m)?t('Temps libre'):'3 × 10';
  return btn('open:'+m,`${pic(m)}<span class="grow"><strong>${model(m)}</strong><small>${t(machines[m][1])}</small></span><span class="hint">${last?icon('check',16):''}${hint}</span>${icon('next',18)}`,'exercise');
}
function dashboard(){
  const plan=group(selected),[name]=plans[plan],ids=program(),future=selected>data.today;
  const added=Array.from(new Set(day().entries.map(e=>e.machine))).filter(m=>!ids.includes(m));
  const all=[...ids,...added],done=day().entries.length;
  const start=ids.find(m=>records(m).length<(cardio(m)?1:3))||ids[0];
  const chosen=matchWorkout(day());
  const focus=chosen?.name||(day().machines?'Ma séance':name);
  const today=selected===data.today;
  const skippedToday=today&&day().plan==='rest';
  let cta=btn('custom',icon('plus',18)+t('Choisir mes machines'),'primary');
  if(day().started)cta=btn('resume',icon('play',16)+t('Reprendre'),'primary');
  else if(ids.length && !future)cta=btn('open:'+start,icon('play',16)+(done?t('Continuer la séance'):t('Démarrer la séance')),'primary');
  else if(future && ids.length)cta=btn('custom',icon('edit',17)+t('Préparer la séance'),'primary');
  else if(skippedToday)cta=`<p class="rest-note">${t('Repos prévu aujourd’hui.')}</p>`;
  else if(plan==='rest'&&!day().machines)cta=`<p class="rest-note">${t('Repos prévu aujourd’hui.')}</p>`;
  else if(plan==='run'&&!day().machines)cta=`<p class="rest-note">${t('Enregistre ta course sur Strava.')}</p>`;
  else if(plan==='stretch'&&!day().machines)cta=btn('stretch-today',icon('play',16)+t('Démarrer le stretching'),'primary');
  const skip=today&&!day().started&&!loggedDay(selected)&&!day().elapsed?
    skippedToday?btn('restore-today',icon('rotate',16)+t('Reprendre le programme'),'secondary day-skip'):
    group(selected)!=='rest'?btn('skip-today',icon('next',16)+t('Passer aujourd’hui'),'secondary day-skip'):'':'';
  return `<div class="welcome row greeting">
    <div><h1>${today?t('Ahla')+', '+escape(username)+' <em>!</em>':label(selected,{weekday:'long',day:'numeric',month:'long'})}</h1>
    <div class="muted flex">${icon('pin',16)} Fitness Park · Bobigny Cœur de Ville</div></div>
    <span class="date cap">${label(selected)}</span>
  </div>
  <div class="dashboard">
    <section class="hero">
      <div class="row hero-title">
        <div class="eyebrow">${chosen?t(name):today?t('Séance du jour'):label(selected)}</div>
        ${btn('library',icon('library',16)+t('Workouts'),'catalog-launch',t('Choisir un workout'))}
      </div>
      <h2>${t(focus)}</h2>
      <div class="details">${icon('machines',18)}${plural(ids.length,'exercice')} <span>·</span> ${icon('clock',16)}${day().started?'<span data-clock></span>':day().elapsed?shortTime(day().elapsed):ids.length?t('Durée libre'):t('Récupération')}</div>
      ${cta}
      ${skip}
      ${ids.length?`<div class="day-guides">
        ${btn('warmup:'+start,icon('clock',16)+t(names.warm)+' · '+routineInfo(warmup(ids)).duration)}
        ${btn('day-demos',icon('cube',17)+t('Exercices 3D'))}
      </div>`:''}
    </section>
    ${month()}
    <section class="program">
      <div class="row"><h2>${t("Au programme")}</h2>${btn('organise',icon('edit',16)+t('Organiser'),'action-key')}</div>
      <div class="panel lineup">${all.map(exercise).join('')||`<p class="empty">${t(plan==='run'?'Enregistre ta course sur Strava.':plan==='stretch'?'Stretching prévu aujourd’hui.':'Aucun exercice prévu. Profite de ta journée de repos.')}</p>`}</div>
    </section>
    ${stats()}
  </div>`;
}
function planEditor(){
  show(t('Programme'),`<p class="cap muted">${label(selected)}</p>
    ${btn('library',icon('machines')+t('Bibliothèque de séances'),'secondary')}
    ${Object.entries(plans).map(([p,v])=>`<label class="choice">${dot(p)}${t(v[0])}<input type="radio" name="plan" value="${p}" ${p===group(selected)?'checked':''}></label>`).join('')}
    <label class="choice"><input type="checkbox" id="repeat"> ${t("Répéter tous les")} ${label(selected,{weekday:'long'})}${language()==='fr'?'s':''}</label>
    <p class="muted">${t("Le programme choisi remplace la liste prévue pour cette date. Tes séries sont conservées.")}</p>
    ${btn('saveplan',t('Enregistrer'),'primary')}
    ${day().plan||day().machines?btn('reset-plan',t('Revenir au programme hebdomadaire'),'secondary'):''}`);
}
function customEditor(){
  const ids=program();
  show(t('Mes exercices'),`<p class="cap muted">${label(selected)}</p>
    <input id="exercise-search" type="search" aria-label="${t('Rechercher une machine')}" placeholder="${t('Rechercher une machine')}">
    <div class="choices">${[...ids,...Object.keys(machines).filter(m=>!ids.includes(m)).sort(gymFirst)].map(m=>`<label class="choice">${pic(m)}<span class="grow">${model(m)}<small>${inGym(m)?t('Ma salle')+' · ':''}${t(machines[m][1])} · ${t(series(m))}</small></span><input type="checkbox" value="${m}" ${ids.includes(m)?'checked':''}></label>`).join('')}</div>
    <p class="empty" id="no-choice" hidden>${t('Aucune machine trouvée.')}</p>
    ${btn('savecustom',t('Enregistrer la séance')+' <span id="selected-count">'+ids.length+'</span>','primary')}`);
}
let range='', starsOnly=false, gymOnly=Boolean(gym);
const catalogIds=()=>gymOnly?[...gymIds]:Object.keys(machines);
const favorite = m=>data.favorites.includes(m);
const clean = s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
function matches(parts){
  const words=clean(term.trim()).split(/\s+/);
  const items=catalogIds().filter(m=>{
    const [name,part,seriesName]=machines[m];
    if((starsOnly&&!favorite(m))||(parts.length&&!parts.includes(part))||(range&&seriesName!==range))return false;
    const search=clean([name,part,t(part),model(m),family(m)].join(' '));
    return words.every(w=>search.includes(w));
  }).sort((a,b)=>Number(favorite(b))-Number(favorite(a)));
  return items;
}
function tiles(){
  const results=matches(filter);
  if(!results.length)return `<div class="empty no-matches">${icon('search',27)}
    <p>${t('Aucune machine trouvée.')}</p>
    ${btn('reset-filters',icon('rotate',17)+t('Effacer les filtres'),'secondary')}
    ${gymOnly?btn('scope:all',t('Tout le catalogue')+icon('next',16),'link'):''}</div>`;
  return results.map(m=>btn('detail:'+m,`${pic(m,'product')}
      ${favorite(m)?`<i class="liked">${icon('heart',17)}</i>`:''}
      <span><small class="series">${t(series(m))}</small><strong>${model(m)}</strong>
      <small>${t(machines[m][1])}</small></span>${icon('next',18)}`,'panel tile')).join('');
}
function noteButton(m){
  return btn('note:'+m,icon('edit',15)+escape(data.notes[m]||t('Mes réglages')),'note-action');
}
function demo(m){return demonstration(machines[m],pic(m,'large'))}
function exerciseTrend(m,extra=false){
  const run=cardio(m),unit=extra?(run?'min':'kg'):(run?'km':'kg');
  const main=run?'Distance par jour':'Charge max par séance';
  const other=run?'Durée (min)':'Volume (kg × répétitions)';
  const points=seriesFor(data,m,run,extra);
  const best=points.reduce((a,b)=>a.value>b.value?a:b);
  return `<div class="trend-metrics">${[main,other].map((title,i)=>
    `<button data-go="metric:${m}:${i}" aria-pressed="${Number(extra)===i}">${t(title)}</button>`).join('')}</div>
    ${graph(points,unit,label,t(extra?other:main))}
    <div class="row personal-best">${icon('trophy',18)}<span class="grow">${t('Record personnel')}</span><strong>${best.value} ${unit}</strong></div>`;
}
function exerciseHistory(m){
  const isRun=cardio(m);
  const dates=Object.keys(data.days).filter(k=>records(m,k).length).sort().reverse();
  if(!dates.length)return `<section class="exercise-log"><h2>${t('Historique')}</h2><p class="muted">${t('Ton historique apparaîtra après la première saisie.')}</p></section>`;
  const sessions=dates.map((k,i)=>`<details class="session-date" ${i===0?'open':''}>
    <summary><span>${label(k,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span>
    <b>${records(m,k).length} ×</b>${icon('down',16)}</summary>
    ${records(m,k).map((e,j)=>`<div class="row"><small>#${j+1}</small><strong class="grow">${summary(e)}</strong>
    <small>${isRun?e.speed+' km/h':t('Repos')+' '+e.rest+' s'}</small></div>`).join('')}
  </details>`).join('');
  return `<section class="exercise-log">
    <div class="row"><h2>${t('Historique')}</h2><button class="link chart-toggle" data-go="curve" aria-expanded="true">${icon('progress',17)}${t('Courbe')}</button></div>
    <div class="trend">${exerciseTrend(m)}</div>${sessions}</section>`;
}
function machineDetail(m){
  show(model(m),`<div class="row"><p class="muted">${family(m)} · ${t(machines[m][1])}</p>
    ${btn('favorite:'+m,icon('heart'),'square heart '+(favorite(m)?'selected':''),favorite(m)?t('Retirer des favoris'):t('Ajouter aux favoris'))}</div>${demo(m)}
    <div class="row machine-tools">${noteButton(m)}${btn('alternatives:'+m,icon('swap',16)+t('Machine occupée ?'),'link')}</div>
    ${selected<=data.today?btn('open:'+m,icon('play',16)+(day().started?t('Utiliser cette machine'):t('Commencer ici')),'primary'):''}
    ${program().includes(m)?btn('custom',t('Modifier la séance'),'secondary'):btn('add:'+m,t('Ajouter au programme'),'secondary')}
    <p class="muted cap">${label(selected)}</p>${exerciseHistory(m)}`);
}
function options(values,selectedValue){
  return values.map(p=>`<option value="${p}" ${p===selectedValue?'selected':''}>${t(p)}</option>`).join('');
}
const muscles=[...new Set(Object.values(machines).map(v=>v[1]))];
function catalog(){
  const ids=catalogIds();
  const ranges=[...new Set(ids.map(series))];
  const stars=t('Favoris')+' ('+ids.filter(favorite).length+')';
  return `<div class="welcome row"><div><h1>${t('Machines')}</h1><p class="muted">${ids.length} ${t('références')}</p></div>
    ${btn('new',icon('plus',20)+'<span>'+t('Ajouter une machine')+'</span>','primary create',t('Ajouter une machine'))}</div>
    ${gym?`<div class="gym-scope">
      <button data-go="scope:gym" aria-pressed="${gymOnly}">${icon('pin',16)}${t('Ma salle')}</button>
      <button data-go="scope:all" aria-pressed="${!gymOnly}">${t('Tout le catalogue')}</button>
    </div>`:''}
    <div class="filters"><div class="search-tools"><label>${icon('search')}<input id="search" type="search" placeholder="${t('Rechercher une machine')}" aria-label="${t('Rechercher une machine')}"></label>
    <button class="heart square" data-go="stars" aria-label="${stars}" title="${stars}" aria-pressed="${starsOnly}">${icon('heart',19)}</button></div>
    <div class="selectors">
    <button id="filter" data-go="body-map" class="${filter.length?'filtered':''}">${icon('machines',16)}<span>${filter.length?t(filter[0])+(filter.length>1?' +'+(filter.length-1):''):t('Tous les muscles')}</span>${icon('down',16)}</button>
    <select aria-label="${t('Gamme')}" id="range"><option value="">${t('Toutes les gammes')}</option>${options(ranges,range)}</select>
    </div></div>
    ${selected===data.today?'':btn('today',label(selected,{day:'numeric',month:'short'})+' · '+t('Aujourd’hui'),'link')}
    <div class="grid" id="tiles">${tiles()}</div>`;
}

function newMachine(){
  show(t('Nouvelle machine'),`<form id="new-machine">
    <label>${t('Nom de la machine')}<input name="name" required maxlength="60" autocomplete="off"></label>
    <label>${t('Muscle')}<select name="muscle">${options(muscles,filter[0])}</select></label>
    <label class="picker">${icon('camera')}<span>${t('Choisir une photo')}</span>
    <input type="file" name="photo" accept="image/*" required></label>
    <img id="preview" alt="" hidden><p role="alert"></p>
    <button class="primary" type="submit">${t('Enregistrer')}</button></form>`);
  const form=$('#new-machine'),preview=$('#preview'),error=form.querySelector('[role=alert]');
  let url;
  form.photo.onchange=()=>{
    if(url)URL.revokeObjectURL(url);
    const file=form.photo.files[0];
    if(!file)return;
    url=URL.createObjectURL(file);
    preview.src=url;
    preview.hidden=false;
    form.querySelector('.picker span').textContent=t('Changer la photo');
  };
  modal.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url)},{once:true});
  form.onsubmit=async event=>{
    event.preventDefault();
    if(busy)return;
    const payload=new FormData(form);
    const submit=form.querySelector('button');
    busy=true;submit.disabled=true;
    let sent=false;
    try{
      payload.set('photo',await resizePhoto(form.photo.files[0]),'machine.jpg');
      sent=true;
      const response=await fetch('/api/machines/',{method:'POST',headers:{'X-CSRFToken':$('#logout input').value},body:payload});
      if([401,403].includes(response.status)){location.reload();return}
      const result=await response.json();
      if(!response.ok){error.textContent=t(result.error);return}
      machines[result.key]=result.machine;remember();
      filter=[];term='';starsOnly=false;range='Perso';gymOnly=false;
      modal.close();render();machineDetail(result.key);
    }catch{
      error.textContent=sent?t('Connexion interrompue. Vérifie le journal avant de réessayer.'):t('Photo illisible.');
    }finally{busy=false;submit.disabled=false}
  };
}

function logEditor(k,id){
  const entry=day(k).entries.find(e=>e.id===id);
  if(id&&!entry)return;
  const ids=[...(gym?.ids||[]).filter(m=>machines[m]),
    ...Object.keys(machines).filter(m=>!inGym(m)).sort((a,b)=>machines[a][0].localeCompare(machines[b][0]))];
  const first=entry?.machine||day(k).entries.at(-1)?.machine||day(k).machines?.[0]||plans[group(k)][3][0]||'runner';
  let muscle=entry?machines[first][1]:'',chosen=entry?first:'',all=!gym||!inGym(first)&&Boolean(entry);
  const parts=[...new Set(Object.values(machines).map(machine=>machine[1]))];
  show(t(entry?'Modifier la saisie':'Ajouter au journal'),`
    <form class="log-form">
      <label>${t('Date')}<input type="date" name="date" required value="${k}" max="${data.today}" ${entry?'disabled':''}></label>
      <input type="hidden" name="machine" value="${chosen}">
      <div class="log-picker">
        <h3>${t('Choisis un muscle')}</h3>
        <div class="body-map" role="group" aria-label="${t('Groupes musculaires')}">${bodies(muscle?[muscle]:[])}</div>
        <div class="body-caption"><span>${t('Dos')}</span><span>${t('Face')}</span></div>
        <div class="log-muscles">${parts.map(part=>`<button type="button" data-log-muscle="${part}" aria-pressed="${part===muscle}">${t(part)}</button>`).join('')}</div>
        <div class="log-scope" hidden><button type="button" data-log-scope="gym">${t('Ma salle')}</button><button type="button" data-log-scope="all">${t('Tout le catalogue')}</button></div>
        <div class="log-machines"></div>
      </div>
      <div class="log-fields"></div>
      <button class="primary log-submit" type="submit" hidden>${t('Enregistrer')}</button>
    </form>`);
  const form=modal.querySelector('form'),fields=form.elements;
  const picker=form.querySelector('.log-picker');
  function refresh(){
    const m=fields.machine.value,e=entry?.machine===m?entry:{};
    form.querySelector('.log-fields').innerHTML=cardio(m)?
      timeFields(e.seconds??600)+logField('km','Distance (km)',e.km??0,0,500,true)+
      (treadmill(m)?logField('kcal','Calories (kcal)',e.kcal??'',0,10000,false,true):'')+
      logField('speed','Vitesse (km/h)',e.speed??0,0,50,true)+logField('slope','Pente (%)',e.slope??0,-10,50,true):
      logField('kg','Poids (kg)',e.kg??0,0,2000,true)+logField('reps','Répétitions',e.reps??10,1,999)+
      logField('rest','Repos (s)',e.rest??defaultRest,0,900);
  }
  function display(){
    picker.querySelectorAll('[data-zone]').forEach(zone=>zone.classList.toggle('lit',zone.dataset.zone===muscle));
    picker.querySelectorAll('[data-log-muscle]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.logMuscle===muscle)));
    const scope=picker.querySelector('.log-scope');
    scope.hidden=!muscle||!gym;
    scope.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.logScope==='all')===all)));
    const matches=ids.filter(m=>machines[m][1]===muscle&&(all||inGym(m)));
    picker.querySelector('.log-machines').innerHTML=muscle?matches.map(m=>`<button type="button" data-log-machine="${m}" aria-pressed="${m===chosen}">
      ${pic(m,'log-photo')}<span><strong>${model(m)}</strong><small>${family(m)}</small></span>${icon(m===chosen?'check':'next',18)}</button>`).join('')||
      `<p class="muted">${t('Aucune machine trouvée.')}</p>`:'';
    fields.machine.value=chosen;
    form.querySelector('.log-submit').hidden=!chosen;
    if(chosen)refresh();else form.querySelector('.log-fields').replaceChildren();
  }
  picker.onclick=event=>{
    const button=event.target.closest('button');
    if(button?.dataset.logMuscle){muscle=button.dataset.logMuscle;chosen='';display();return}
    if(button?.dataset.logScope){all=button.dataset.logScope==='all';chosen='';display();return}
    if(button?.dataset.logMachine){chosen=button.dataset.logMachine;display();form.querySelector('.log-fields').scrollIntoView({block:'nearest'});return}
    const zone=event.target.closest('[data-zone]');
    if(zone){muscle=zone.dataset.zone;chosen='';display()}
  };
  display();
  form.onsubmit=async event=>{
    event.preventDefault();
    if(!chosen)return;
    const machine=fields.machine.value,date=fields.date.value;
    const values=cardio(machine)?{seconds:readTime(fields),km:+fields.km.value,speed:+fields.speed.value,slope:+fields.slope.value,
      kcal:fields.kcal?.value===''||!fields.kcal?null:+fields.kcal.value}:
      {kg:+fields.kg.value,reps:+fields.reps.value,rest:+fields.rest.value};
    if(await request('log',{date,machine,...values,id,requestId:crypto.randomUUID()})){
      modal.close();render();notice(t('Journal mis à jour.'));
      document.getElementById('log-'+date)?.scrollIntoView({block:'center'});
    }
  };
}
function logField(name,title,value,min,max,decimal=false,optional=false){
  return `<label>${t(title)}<input name="${name}" type="number" inputmode="${decimal?'decimal':'numeric'}" step="${decimal?'any':1}" min="${min}" max="${max}" value="${value}" ${optional?'':'required'}></label>`;
}
function timeFields(s){
  return logField('minutes','Durée (min)',Math.floor(s/60),0,1440)+logField('seconds','Secondes',s%60,0,59);
}
const readTime=f=>60*Number(f.minutes.value)+Number(f.seconds.value);
function sessionEditor(k){
  const d=day(k);
  show(label(k),`${dot(group(k))} ${t(plans[group(k)][0])}
    ${d.started?`<p>${t('Séance en cours')}</p>`:`<form class="log-form">
      ${routines(k).length?`<small>${t('Durée hors échauffement et stretching')}</small>`:''}
      <div class="log-fields">${timeFields(d.elapsed)}</div>
      <button class="primary" type="submit">${t('Modifier la durée')}</button></form>`}
    ${btn('log-plan:'+k,icon('calendar')+t('Modifier le programme'),'secondary')}
    ${btn('log-custom:'+k,icon('edit')+t('Mes exercices'),'secondary')}
    ${d.started?'':btn('clear-log:'+k,icon('trash')+t('Supprimer la séance'),'danger')}`);
  const form=modal.querySelector('form');
  if(form)form.onsubmit=async event=>{
    event.preventDefault();
    if(await request('duration',{date:k,elapsed:readTime(form.elements)})){
      modal.close();render();notice(t('Journal mis à jour.'));
    }
  };
}
function entries(m,k){
  return records(m,k).map((e,i)=>`<div class="record"><span>${cardio(m)?(treadmill(m)?t('Tapis'):'Cardio'):t('Série')+' '+(i+1)}</span>
    <b>${summary(e)}</b><small>${cardio(m)?e.speed+' km/h'+(treadmill(m)?' · '+e.slope+' %':''):t('Repos')+' '+e.rest+' s'}</small>
    ${page==='history'?btn('edit-log:'+k+':'+e.id,icon('edit',16),'square',t('Modifier la saisie')+' '+(i+1)):''}
    ${btn('delete:'+k+':'+e.id,icon('trash',16),'square',t('Supprimer la saisie')+' '+(i+1))}</div>`).join('');
}
function journal(){
  const dates=Object.keys(data.days).filter(k=>loggedDay(k)||day(k).started||day(k).elapsed).sort().reverse();
  return `<div class="welcome row"><div><h1>${t("Journal")}</h1><p class="muted">${dates.length} ${dates.length===1?t('journée d’entraînement'):t('journées d’entraînement')}</p></div>${btn('export',icon('download',16)+'CSV','secondary')}</div>
    ${btn('new-log',icon('plus')+t('Ajouter au journal'),'primary new-log')}
    <div class="journal">${dates.map(k=>`<section class="panel" id="log-${k}">
    <div class="row"><h2 class="cap">${label(k,{day:'numeric',month:'long',year:'numeric'})}</h2>${btn('date:'+k,shortTime(totalTime(k))+icon('next',16),'link')}</div>
    <small>${dot(group(k))} ${t(plans[group(k)][0])}${matchWorkout(day(k))?' · '+t(matchWorkout(day(k)).name):''}</small>
    <div class="row log-tools">${btn('session:'+k,icon('edit',16)+t('Modifier la séance'),'link')}${btn('new-log:'+k,icon('plus',16)+t('Ajouter'),'link')}</div>
    ${routines(k).map(r=>`<div class="row routine-row">${icon('clock',17)}<strong class="grow">${t(names[r.kind])}</strong>${duration(r.seconds)}
      ${btn('delete-routine:'+k+':'+r.id,icon('trash',16),'square',t('Supprimer')+' '+t(names[r.kind]))}</div>`).join('')}
    ${[...new Set(day(k).entries.map(e=>e.machine))].map(m=>`<div class="row entry">${pic(m,'journal-photo')}<strong class="grow">${model(m)}</strong></div>${entries(m,k)}`).join('')}
    </section>`).join('')||`<section class="panel empty">${icon('history',40)}<h2>${t("Ton journal est prêt")}</h2><p>${t("Retrouve ici tes séries et tes séances de tapis.")}</p>${btn('calendar',t('Voir mon programme'),'link')}</section>`}</div>`;
}

const drafts=new Map();
const draftStorage='yfit.session-draft.v2.'+username;
const privateDraftStorage='yfit.private-draft.v2.'+username;
const privateDraftSetting='yfit.private-draft-enabled.v2.'+username;
let draftPrivateEnabled=false;
try{draftPrivateEnabled=localStorage.getItem(privateDraftSetting)==='1'}catch{}
const preWorkoutStorage='yfit.pre-workout.v2.'+username;
let preWorkoutStep;
try{preWorkoutStep=JSON.parse(sessionStorage.getItem(preWorkoutStorage))}catch{}
const preWorkoutTarget=()=>preWorkoutStep?.date===selected?preWorkoutStep.machine:'';
function setPreWorkoutTarget(machine){
  preWorkoutStep={date:selected,machine};
  try{sessionStorage.setItem(preWorkoutStorage,JSON.stringify(preWorkoutStep))}catch{}
}
function clearPreWorkoutTarget(){
  preWorkoutStep=undefined;
  try{sessionStorage.removeItem(preWorkoutStorage)}catch{}
}
function saveDraft(){
  if(!draft||!day().started)return;
  const saved=JSON.stringify({date:selected,machine:day().current,values:draft,at:Date.now()});
  try{sessionStorage.setItem(draftStorage,saved)}catch{}
  if(draftPrivateEnabled)try{localStorage.setItem(privateDraftStorage,saved)}catch{}
}
function clearDraft(){
  try{sessionStorage.removeItem(draftStorage)}catch{}
  try{localStorage.removeItem(privateDraftStorage)}catch{}
}
function initDraft(){
  const m=day().current,e=records(m).at(-1)||previous(m)?.entry;
  const key=selected+':'+m;
  if(!drafts.has(key)){
    const values={machine:m,kg:e?.kg??0,reps:e?.reps??10,
      rest:records(m).at(-1)?.rest??defaultRest,speed:e?.speed??6,slope:e?.slope??0,minutes:10,km:'',kcal:''};
    try{
      const saved=JSON.parse(sessionStorage.getItem(draftStorage)||
        (draftPrivateEnabled?localStorage.getItem(privateDraftStorage):null));
      if(saved?.date===selected&&saved.machine===m&&Date.now()-saved.at<86400000)
        for(const name of Object.keys(values))if(name in saved.values)values[name]=saved.values[name];
    }catch{}
    drafts.set(key,values);
  }
  draft=drafts.get(key);
}
const fields={
  kg:['Poids (kg)',2.5,0,2000], reps:['Répétitions',1,1,999],rest:['Repos (s)',15,0,900],
  speed:['Vitesse (km/h)',0.5,0,50],slope:['Pente (%)',0.5,-10,50],minutes:['Durée (min)',1,0.01,1440],km:['Distance (km)',0.1,0,500],kcal:['Calories (kcal)',10,0,10000]
};
function readWeight(input){
  const value=input.value.trim().replace(',','.');
  const valid=/^(?:[0-9]+(?:[.][0-9]{0,2})?|[.][0-9]{1,2})$/.test(value)&&Number(value)<=fields.kg[3];
  input.setCustomValidity(valid||!input.value?'':t('Entre un poids de 0 à 2 000 kg avec deux décimales maximum.'));
  draft.kg=valid?Number(value):'';
}
function weightField(name,step){
  const adjust=(direction,amount)=>{
    const value=String(amount).replace('.',language()==='fr'?',':'.');
    const sign=direction==='less'?'−':'+';
    return btn(direction+':kg'+(amount===step?'':':'+amount),sign+value,'square',sign+value+' kg');
  };
  return `<div class="field weight-field">
    <label for="kg">${name} ${icon('edit',14)}</label>
    ${adjust('less',6)}${adjust('less',step)}
    <input id="kg" data-field="kg" title="${t('Saisir au clavier')}" type="text" inputmode="decimal" enterkeyhint="done"
      autocomplete="off" required value="${draft.kg}" placeholder="kg">
    ${adjust('more',step)}${adjust('more',6)}
  </div>`;
}
function field(k){
  const [key,step,min,max]=fields[k],name=t(key);
  if(k==='kg')return weightField(name,step);
  return `<div class="field"><label for="${k}">${name}</label>${btn('less:'+k,icon('minus'),'square',t('Réduire')+' '+name)}
    <input id="${k}" data-field="${k}" type="number" step="${['reps','rest','kcal'].includes(k)?1:'any'}" inputmode="${['reps','rest','kcal'].includes(k)?'numeric':'decimal'}" min="${min}" max="${max}" value="${draft[k]}" placeholder="${k==='kcal'?t('Depuis le tapis'):'Auto'}" ${['km','kcal'].includes(k)?'':'required'}>
    ${btn('more:'+k,icon('plus'),'square',t('Augmenter')+' '+name)}</div>`;
}
let lockUntil=0;
const runningSeconds=()=>Math.max(0,Math.floor((currentTime()-day().treadmill)/1000));
function workout(){
  const d=day(),m=d.current,last=previous(m);
  const order=program(),flow=workoutFlow(order,m,d.entries,cardio);
  return `<div class="work ${focusMode?'focus-work':''}">
    <div class="row workhead">
      ${btn('calendar',icon('prev',16)+t('Retour'),'action-key')}
      <span class="flex">${icon('clock',17)}<b data-clock></b></span>
      ${btn('finish',t('Terminer'),'link')}
    </div>
    <div class="work-mode-row">${btn('work-mode',focusMode?t('Voir les détails'):t('Mode simple'),'work-mode')}</div>
    <div class="columns">
      <section>${demo(m)}<h1>${model(m)}</h1>
      <p class="muted">${t(machines[m][1])} · ${family(m)}</p>
      ${last?`<div class="last">${icon('history',18)} ${t('Dernière fois')} · ${summary(last.entry)}</div>`:''}
      <div class="row machine-tools">${noteButton(m)}${btn('alternatives:'+m,icon('swap',16)+t('Machine occupée ?'),'link')}</div></section>
      <section class="work-inputs">${workInputs(m,flow)}</section>
    </div>
    ${exerciseHistory(m)}
  </div>`;
}
function workInputs(m,flow){
  const d=day(),run=cardio(m),n=flow.logged(m);
  const latest=records(m).at(-1);
  const warmNext=treadmill(m)&&n&&!d.treadmill&&preWorkoutTarget();
  const next=flow.next,done=Boolean(warmNext)||(flow.complete(m)&&!d.treadmill);
  const inputKeys=run?['speed',...(treadmill(m)?['slope']:[]),...(!d.treadmill?['minutes']:[]),'km',...(treadmill(m)?['kcal']:[])]:['kg','reps','rest'];
  const advance=warmNext?btn('warmup-next',icon('clock',17)+t('Continuer vers l’échauffement'),'primary advance'):
    next?btn('open:'+next,'<span>'+t('Suivant')+' · '+model(next)+'</span>'+icon('arrow',17),'primary advance'):
    btn('finish',icon('check')+t('Terminer la séance'),'primary');
  const save=run?(treadmill(m)?t('Enregistrer le tapis'):t('Enregistrer le cardio')):t('Valider la série')+' '+(n+1)+' / '+flow.target(m);
  const extra=run?t('Ajouter un cardio'):t('Ajouter une série');
  return `
    ${run?`<div class="row runbar">${d.treadmill?`<b id="runTime"></b>${btn('cancel',t('Annuler le chrono'),'link')}`:btn('run',icon('play',16)+(treadmill(m)?t('Chronométrer le tapis'):t('Chronométrer le cardio')),'secondary')} </div>`:''}
    <div class="panel controls">${inputKeys.map(field).join('')}</div>
    ${run?`<p class="muted info">${t('Distance calculée selon la vitesse ou saisie depuis le tapis.')}${treadmill(m)?' '+t('Recopie les calories affichées sur le tapis.'):''}</p>`:
      `<div id="countdown" hidden>
        <span>${t('Repos')} <b id="left"></b></span>
        ${btn('extra','+15 s','timer-key')}${btn('skip',t('Passer')+icon('next',16),'timer-key')}
      </div>`}
    <div class="validate">${done?advance:btn(run?'cardio':'set',icon('check')+save,'primary')}</div>
    ${latest&&treadmill(m)?`<div class="treadmill-result"><div><b>${duration(latest.seconds)}</b><small>${t('Durée')}</small></div><div><b>${latest.km} km</b><small>${t('Distance')}</small></div><div><b>${latest.kcal??'—'}</b><small>kcal</small></div></div>`:''}
    ${latest&&navigator.onLine&&!pending.length?btn('undo-last:'+latest.id,icon('rotate',16)+t('Annuler la dernière saisie'),'undo-last'):''}
    <div class="work-links row">
      ${btn('work-list',icon('list',16)+t('Mes exercices')+(program().length?' <b>'+flow.finished+'/'+program().length+'</b>':''),'action-key queue')}
      ${done?btn(run?'cardio':'set',icon('plus',15)+extra,'link'):
        next&&!d.treadmill?btn('open:'+next,t('Suivant')+icon('arrow',16),'link'):''}
    </div>
    ${n?`<div class="panel saved">${entries(m,selected)}</div>`:''}`;
}
function refreshLog(){
  // Keep the 3D view, its angle and playback state while logging.
  const m=day().current,flow=workoutFlow(program(),m,day().entries,cardio);
  $('.work-inputs').innerHTML=workInputs(m,flow);
  $('.work .exercise-log').outerHTML=exerciseHistory(m);
  tick();
}
function workList(){
  const {current,entries}=day();
  const order=[...new Set([...program(),current,...entries.map(e=>e.machine)])];
  const flow=workoutFlow(order,current,entries,cardio);
  show(t('Mes exercices'),`<div class="choices">${order.map(m=>{
    const active=m===current;
    const hint=flow.logged(m)>flow.target(m)?flow.logged(m)+' ×':flow.logged(m)+' / '+flow.target(m);
    return btn(active?'close':'open:'+m,`${pic(m)}<span class="grow"><strong>${model(m)}</strong>
      <small>${active?t('En cours'):t(machines[m][1])}</small></span><span class="hint">${hint}</span>
      ${icon(flow.complete(m)?'check':active?'play':'next',17)}`,'exercise'+(active?' current':''));
  }).join('')}</div>${btn('machines',icon('plus',17)+t('Toutes les machines'),'secondary')}`);
}
const checkRest=restTimer(()=>{
  if(!modal.open)notice(t('Repos terminé !'));
  signalRest();
});
function tick(){
  const live=active();
  if(!document.hidden)checkRest(live?day(live).restUntil:null,currentTime());
  if(!live)return;
  document.querySelectorAll('[data-clock]').forEach(node=>node.textContent=duration(elapsed(day(live))));
  if($('#runTime')){
    $('#runTime').textContent=duration(runningSeconds());
    $('.validate button').disabled=runningSeconds()<1;
  }
  if($('#countdown')){
    const left=Math.max(0,Math.ceil((day().restUntil-currentTime())/1000));
    $('#countdown').hidden=!left;
    $('#countdown [data-go="extra"]').disabled=left>=900;
    $('#left').textContent=duration(left);
  }
}
function go(next,scroll=true){page=next;render(scroll)}
const familyName=g=>g==='stretch'?'Stretching':t(plans[g][0]);
const variants=g=>g==='stretch'?stretches.map(id=>({id,name:names[id],group:g})):workouts.filter(w=>w.group===g&&w.ids.every(m=>machines[m]));
const lookup=id=>workouts.find(w=>w.id===id)||variants('stretch').find(w=>w.id===id);
const backTo=(route,text)=>btn(route,icon('prev',16)+text,'link');
function library(group){
  const card=(route,title,info,leading)=>btn(route,
    leading+'<span class="grow"><strong>'+title+'</strong><small>'+info+'</small></span>'+icon('next',16),'routine-choice');
  if(!group){
    const groups=[...Object.keys(collections),'stretch'];
    show(t('Bibliothèque de séances'),'<p class="muted cap">'+label(selected)+' · '+t('Ma salle')+'</p>'+groups.map(g=>{
      const list=variants(g);
      return card('library:'+g,familyName(g),list.length+' '+t('séances'),
        '<span class="collection-icon" style="--tint:'+(plans[g]?.[2]||'#62debb')+'">'+icon(g==='stretch'?'clock':'machines')+'</span>');
    }).join(''));
  }else{
    show(familyName(group),backTo('library',t('Bibliothèque de séances'))+variants(group).map(({id,name,ids},i)=>{
      const info=ids?plural(ids.length,'exercice')+' · '+ids.slice(0,2).map(model).join(' / '):
        routineInfo(id).duration+' · '+routineInfo(id).muscles.join(', ');
      return card('preview:'+id,t(name),info,ids?pic(ids[0]):'<em>0'+(i+1)+'</em>');
    }).join(''));
  }
  modal.scrollTop=0;
}
function preview(id){
  const {group:g,name,ids}=lookup(id),warm=ids?warmup(ids,g):'lower';
  const steps=kind=>guideSteps(id,kind);
  const muscles=ids?[...new Set(ids.map(m=>t(machines[m][1])))]:routineInfo(id).muscles;
  const list=ids?ids.map(m=>btn('movement:'+id+':'+m,`${pic(m)}<span class="grow"><strong>${model(m)}</strong>
    <small>${family(m)}</small><b>${t(machines[m][1])}</b></span><span>3 × 10</span>${icon('play',14)}`,'exercise')).join(''):steps(id);
  const blocked=active()&&(!ids||selected<=data.today);
  const actions=blocked?'<p>'+t('Termine la séance en cours avant de changer de programme.')+'</p>':
    (selected<=data.today?btn('launch:'+id,icon('play',17)+t('Démarrer la séance'),'primary'):
      ids?'':'<p>'+t('Choisis aujourd’hui pour démarrer.')+'</p>')+
    (ids?btn('schedule:'+id,icon('calendar',17)+t('Planifier')+' · '+label(selected,{day:'numeric',month:'short'}),'secondary'):'');
  show(t(name),backTo('library:'+g,familyName(g))+`<div class="workout-sheet">
    <small>${t('Muscles ciblés')}</small><strong>${muscles.join(' · ')}</strong>
    <details><summary>${t(names.warm)} · ${routineInfo(warm).duration}</summary>${steps(warm)}</details>
    <h3>${ids?plural(ids.length,'exercice')+' · '+t('Repos')+' '+defaultRest+' s':t('Sans machine')+' · '+routineInfo(id).duration}</h3>
    ${list}
    ${ids&&!blocked?'<p class="muted">'+t('Le programme choisi remplace la liste prévue pour cette date. Tes séries sont conservées.')+'</p>':''}
    ${actions}</div>`);
  modal.scrollTop=0;
}
function previewMove(id,key){
  const [kind,i]=key.split('-');
  const ids=id==='day'?program():lookup(id).ids;
  const steps=i===undefined?ids:routineInfo(kind).steps.map((_,j)=>kind+'-'+j);
  const title=i===undefined?model(key):routineInfo(kind).steps[i].name;
  const index=steps.indexOf(key);
  const back=id==='day'?backTo('day-demos',t('Exercices 3D')):backTo('preview:'+id,t(lookup(id).name));
  const move=(delta,label)=>btn('movement:'+id+':'+steps[index+delta],icon(delta===1?'next':'prev'),'square',t(label));
  const pager=steps.length>1?`<div class="demo-pager row">${index>0?move(-1,'Précédent'):'<span></span>'}
    <span>${index+1} / ${steps.length}</span>${index<steps.length-1?move(1,'Suivant'):'<span></span>'}</div>`:'';
  show(title,back+(i===undefined?demo(key):routineDemo(kind,Number(i)))+pager);
}
function guideSteps(id,kind){
  return routineInfo(kind).steps.map(({name,muscle,time},i)=>btn('movement:'+id+':'+kind+'-'+i,
    `<span class="grow">${name}<small>${muscle}</small></span>${time}${icon('play',14)}`,'guide-step')).join('');
}
function dayDemos(){
  const ids=program(),kind=warmup(ids),warm=routineInfo(kind);
  show(t('Exercices 3D'),`<div class="workout-sheet">
    <h3>${t(names.warm)} · ${warm.duration}</h3>
    ${guideSteps('day',kind)}
    <h3>${t('Au programme')}</h3>
    ${ids.map(m=>btn('movement:day:'+m,`${pic(m)}<span class="grow"><strong>${model(m)}</strong>
      <small>${family(m)}</small></span>${icon('play',16)}`,'exercise')).join('')}
  </div>`);
  modal.scrollTop=0;
}
async function chooseWorkout(id,launch){
  const {ids,group:plan}=lookup(id);
  if(!ids){
    const stretch=()=>guided(id);
    routinePicker(show,kind=>guided(kind,stretch),stretch,'lower');
    modal.scrollTop=0;
    return;
  }
  if(matchWorkout(day())?.id!==id&&!await request('custom',{machines:ids,plan}))return;
  modal.close();
  go('calendar');
  if(launch)await openMachine(ids[0]);
  else notice(t('Programme mis à jour.'));
}
function guided(kind,proceed){
  runRoutine(kind,show,async(savedKind,seconds)=>{
    if(seconds>0){
      if(!await request('routine',{kind:savedKind,seconds}))return;
      render();
    }
    if(proceed)await proceed();
    else{
      modal.close();
      if(seconds>0)notice(t('Journal mis à jour.'));
    }
  },proceed);
}
function offerRoutine(machine){
  const proceed=machine?()=>{modal.close();return openMachine(machine,true)}:null;
  const ids=program();
  const kind=machine?warmup(ids.includes(machine)?ids:[machine]):undefined;
  routinePicker(show,chosen=>guided(chosen,proceed),proceed,kind);
  modal.scrollTop=0;
}
function offerPreWorkout(machine){
  const saved=day().entries.find(e=>treadmill(e.machine));
  if(saved){offerRoutine(machine);return}
  show(t('Avant la séance'),`<div class="pre-workout-steps">
    <div><b>1</b><span><strong>${t('Tapis de course')}</strong><small>${t('Durée, distance et calories')}</small></span></div>
    <div><b>2</b><span><strong>${t('Échauffement')}</strong><small>${t('Adapté à la séance du jour')}</small></span></div>
    <div><b>3</b><span><strong>${t('Exercices')}</strong></span></div>
  </div>${btn('pre-run:'+machine,icon('play',17)+t('Commencer par le tapis'),'primary')}
  ${btn('pre-skip:'+machine,t('Passer le tapis'),'link pre-skip')}`);
}
async function openMachine(m,ready=false){
  if(selected>data.today){
    show(model(m),demo(m)+`<p>${t(machines[m][1])} · ${label(selected)}</p>`+btn('custom',t('Modifier cette séance'),'primary'));
    return;
  }
  if(active() && active()!==selected){
    show(t('Séance en cours'),`<p class="cap">${label(active())}</p>${btn('resume',t('Reprendre la séance'),'primary')}`);return;
  }
  if(day().started&&m===day().current){
    if(m===preWorkoutTarget())clearPreWorkoutTarget();
    initDraft();go('work');return;
  }
  if(!day().started&&!ready){offerPreWorkout(m);return}
  if(day().treadmill && m!==day().current){
    notice(t('Enregistre ou annule le cardio avant de changer de machine.'));
    initDraft();go('work');return;
  }
  if(await request('start',{machine:m})){
    if(m===preWorkoutTarget())clearPreWorkoutTarget();
    initDraft();go('work');
  }
}
async function handle(action,a,b){
  if(busy)return;
  $('#notice').hidden=true;
  modal.querySelector('.sheet-status')?.remove();
  if(action==='close'){modal.close();return}
  if(action==='work-list'){workList();return}
  if(action==='work-mode'){
    focusMode=!focusMode;
    try{localStorage.setItem('yfit.focus-mode.v1',focusMode?'1':'0')}catch{}
    $('.work').classList.toggle('focus-work',focusMode);
    $('.work-mode').textContent=t(focusMode?'Voir les détails':'Mode simple');
    return;
  }
  if(action==='day-demos'){dayDemos();return}
  if(action==='warmup'){
    if(selected>data.today)dayDemos();
    else if(day().treadmill)notice(t('Enregistre ou annule le cardio avant de changer de machine.'));
    else if(!day().started&&!day().entries.some(e=>treadmill(e.machine)))offerPreWorkout(a);
    else offerRoutine(a);
    return;
  }
  if(action==='pre-run'){
    setPreWorkoutTarget(a);modal.close();await openMachine('runner',true);return;
  }
  if(action==='pre-skip'){
    clearPreWorkoutTarget();offerRoutine(a);return;
  }
  if(action==='warmup-next'){
    const target=preWorkoutTarget();
    if(target)offerRoutine(target);
    return;
  }
  if(action==='sync'){
    if(modal.open)modal.close();
    if(navigator.onLine)await reconnect();else notice(t('Connexion requise.'));
    return;
  }
  if(action==='offline'){offlineSettings();return}
  if(action==='draft-persist'){
    draftPrivateEnabled=!draftPrivateEnabled;
    try{
      if(draftPrivateEnabled){localStorage.setItem(privateDraftSetting,'1');saveDraft()}
      else {localStorage.removeItem(privateDraftSetting);localStorage.removeItem(privateDraftStorage)}
    }catch{draftPrivateEnabled=false;notice(t('Stockage local indisponible.'))}
    offlineSettings();return;
  }
  if(action==='enable-offline'){
    if(pending.length)return;
    if(offlineEnabled){clearCopy(username);offlineEnabled=false}
    else{
      if(!navigator.serviceWorker?.controller){notice(t('Actualise la page puis réessaie.'));return}
      offlineEnabled=true;
      remember();
      if(!offlineEnabled)return;
    }
    modal.close();notice(t(offlineEnabled?'Hors ligne activé':'Copie supprimée.'));return;
  }
  if(action==='profile'){
    show(escape(username),`${profileCard(data,label,btn)}<div class="profile-actions">${btn('offline',icon('download')+t('Hors ligne et brouillon'),'secondary')}${btn('coach',icon('calendar')+t('Ma semaine'),'secondary')}${btn('progress',icon('bars')+t('Progrès'),'secondary')}${username==='yessin'&&!local?`<a class="secondary" href="/manage/">${t('Gestion des comptes')}</a>`:''}</div><p>Fitness Park · Bobigny Cœur de Ville</p><p class="muted install-tip">${t("Sur iPhone, ouvre YFit dans Safari, puis choisis Partager et Sur l’écran d’accueil.")}</p>${local?`<p>${t('Version locale')}</p>`:`<button class="secondary" form="logout">${t('Se déconnecter')}</button>`}`);return;
  }
  if(action in tabs){modal.close();go(action);return}
  if(action==='coach'){coach();return}
  if(action==='stretch-today'){routinePicker(show,kind=>guided(kind),null,'lower');return}
  if(action==='graph'){focusMachine=a;progressTab='lifts';modal.close();go('progress');return}
  if(action==='progress-tab'){progressTab=a;render();return}
  if(action==='export'){exportLog(data,machines);return}
  if(action==='body-report'){
    reportMonth=a||data.today.slice(0,7);reportMode='month';progressTab='body';
    modal.close();go('progress');return;
  }
  if(action==='period'){reportMode=a;reportMonth=data.today.slice(0,7);render();return}
  if(action==='report-month'){
    const month=shiftMonth(reportMonth,Number(a));
    if(month<=data.today.slice(0,7)&&month>='1000-01')reportMonth=month;
    render();return;
  }
  if(action==='body-field'){bodyField=a;render();return}
  if(action==='measure'){measure(a);return}
  if(action==='delete-measure'){
    show(t('Supprimer cette saisie ?'),btn('destroy-measure:'+a,t('Supprimer'),'danger')+btn('close',t('Annuler'),'secondary'));return;
  }
  if(action==='destroy-measure'){
    const form=new FormData();form.set('date',a);form.set('delete','1');
    await saveMeasurement(form);return;
  }
  if(action==='alternatives'){alternatives(a,b==='all');return}
  if(action==='swap'){
    if(day().treadmill){notice(t('Enregistre ou annule le cardio avant de changer de machine.'));return}
    const ids=program().includes(a)?program().map(m=>m===a?b:m):[...program(),b];
    if(await request('custom',{machines:ids})){
      modal.close();
      if(page==='work')await openMachine(b);
      else {go('calendar');notice(t('Programme mis à jour.'))}
    }
    return;
  }
  if(action==='date'||action==='today'){
    selected=a||data.today;
    go(page==='machines'?'machines':'calendar',page==='history');return;
  }
  if(action==='calendar-size'){
    monthExpanded=!monthExpanded;render();return;
  }
  if(action==='week-jump'){
    const dt=asDate(selected);dt.setDate(dt.getDate()+7*Number(a));
    selected=key(dt);render();return;
  }
  if(action==='month'){
    const dt=asDate(selected);dt.setDate(1);dt.setMonth(dt.getMonth()+Number(a));
    selected=key(dt);render();return;
  }
  if(action==='library'){library(a);return}
  if(action==='preview'){preview(a);return}
  if(action==='movement'){previewMove(a,b);return}
  if(action==='launch'||action==='schedule'){await chooseWorkout(a,action==='launch');return}
  if(action==='organise'){
    const chosen=matchWorkout(day());
    const option=(route,symbol,name)=>btn(route,icon(symbol,18)+'<span>'+t(name)+'</span>'+icon('next',16),'menu-option');
    show(t('Organiser'),`<div class="organise-menu">
      ${option('custom','edit','Mes exercices')}
      ${option('plan','machines','Groupes')}
      ${option('coach','calendar','Ma semaine')}
      ${chosen?option('preview:'+chosen.id,'library','Voir la séance'):''}
      ${selected<=data.today&&!active()?option('library:stretch','clock','Stretching'):''}
    </div>`);
    return;
  }
  if(action==='plan'){planEditor();return}
  if(action==='custom'){modal.close();customEditor();return}
  if(action==='saveplan'||action==='savecustom'){
    const plan=action==='saveplan';
    const payload=plan?{plan:$('[name=plan]:checked').value,repeat:$('#repeat').checked}:
      {machines:[...modal.querySelectorAll('input:checked')].map(e=>e.value)};
    if(!plan&&!payload.machines.length){show(t('Aucun exercice'),`<p>${t('Prévoir une journée de repos ?')}</p>${btn('restday',t('Journée de repos'),'primary')}`);return}
    if(await request(plan?'plan':'custom',payload)){modal.close();go(page==='history'?'history':'calendar',false);notice(t('Programme mis à jour.'))}
    return;
  }
  if(action==='restday'){if(await request('plan',{plan:'rest'})){modal.close();go('calendar')}return}
  if(action==='skip-today'&&selected===data.today&&!day().started&&!loggedDay(selected)){
    const shift=Boolean(day().machines?.length)||!['rest','run','stretch'].includes(group(selected));
    if(await request('postpone',{shift,date:data.today})){
      render();notice(t(shift?'Séance reportée au prochain jour disponible.':'Repos prévu aujourd’hui.'));
    }
    return;
  }
  if(action==='restore-today'&&selected===data.today&&day().plan==='rest'){
    if(await request('reset_plan',{date:data.today})){render();notice(t('Programme mis à jour.'))}
    return;
  }
  if(action==='new'){newMachine();return}
  if(action==='note'){
    show(t('Mes réglages'),`<p>${model(a)}</p><textarea id="note-text" maxlength="240" aria-label="${t('Mes réglages')}" placeholder="${t('Siège, poignées, repères…')}"></textarea>${btn('save-note:'+a,t('Enregistrer'),'primary')}`);
    $('#note-text').value=data.notes[a]||'';
    return;
  }
  if(action==='save-note'){
    if(await request('note',{machine:a,text:$('#note-text').value})){
      if(page==='machines')machineDetail(a);
      else {modal.close();render();notice(t('Réglages enregistrés.'))}
    }
    return;
  }
  if(action==='body-map'){
    musclePicker(show,filter,parts=>matches(parts).length,parts=>{filter=parts;render()});
    return;
  }

  if(action==='reset-filters'){term=range='';starsOnly=false;filter=[];render();return}
  if(action==='scope'){gymOnly=a==='gym';range='';render(false);return}
  if(action==='stars'){starsOnly=!starsOnly;render();return}
  if(action==='favorite'){
    if(await request('favorite',{machine:a,enabled:!data.favorites.includes(a)})){
      render();machineDetail(a);
    }
    return;
  }
  if(action==='detail'){machineDetail(a);return}
  if(action==='add'){
    if(await request('custom',{machines:[...program(),a]})){
      modal.close();go('calendar');notice(t('Machine ajoutée.'));
    }
    return;
  }
  if(action==='open'){modal.close();await openMachine(a);return}
  if(action==='resume'){
    modal.close();if(!active()){go('calendar');return}
    selected=active();initDraft();go('work');return;
  }
  if(action==='less'||action==='more'){
    const [,defaultStep,min,max]=fields[a],input=$('#'+a);
    const step=a==='kg'&&b==='6'?6:defaultStep;
    if(a==='kg'){
      readWeight(input);
      if(input.value&&!input.reportValidity())return;
    }
    input.value=Math.min(max,Math.max(min,Number((Number(a==='kg'?draft.kg:input.value)+(action==='less'?-step:step)).toFixed(2))));
    draft[a]=Number(input.value);saveDraft();return;
  }
  if(action==='set'||action==='cardio'){
    if(action==='set'&&day().restUntil>currentTime())return;
    if(action==='cardio'&&day().treadmill&&runningSeconds()<1)return;
    if(action==='set')readWeight($('#kg'));
    if([...app.querySelectorAll('input')].some(e=>!e.reportValidity()))return;
    const {kg,reps,rest,speed,slope,minutes,km,kcal}=draft;
    if(action==='set'&&rest>0)prepareRestSound();
    const seconds=day().treadmill?runningSeconds():Math.round(minutes*60);
    const payload=action==='set'?{kg,reps,rest,machine:day().current}:{speed,slope,seconds,km:km===''?speed*seconds/3600:km,
      kcal:kcal===''?null:kcal};
    if(await request(action,payload)){
      if(action==='cardio'){draft.km='';draft.kcal='';saveDraft();notice(t('Cardio enregistré.'))}
      refreshLog();
      lockUntil=performance.now()+380;
      const last=$('.saved .record:last-child');
      if(last)last.classList.add('just-saved');
    }
    return;
  }
  if(action==='undo-last'){
    const latest=records(day().current).at(-1);
    if(latest?.id===Number(a)&&await request('remove',{id:latest.id})){
      refreshLog();notice(t('Dernière saisie annulée.'));
    }
    return;
  }
  if(action==='extra'||action==='skip'){
    if(action==='extra')prepareRestSound();
    const seconds=action==='skip'?0:Math.min(900,Math.ceil((day().restUntil-currentTime())/1000)+15);
    if(await request('rest',{seconds}))tick();
    return;
  }
  if(action==='review-run'){
    modal.close();
    $('.work-inputs').scrollIntoView({block:'center'});
    $('.validate button').focus({preventScroll:true});
    return;
  }
  if(action==='cancel'){
    show(t('Arrêter le chrono ?'),`<p class="muted">${duration(runningSeconds())} · ${model(day().current)}</p>
      ${btn('close',icon('play',16)+t('Continuer'),'primary')}${btn('discard-run',t('Annuler le chrono'),'danger')}`);
    return;
  }
  if(action==='run'||action==='discard-run'){
    if(await request(action==='run'?'run':'cancel')){modal.close();refreshLog()}
    return;
  }
  if(action==='new-log'||action==='edit-log'){
    if(!navigator.onLine||pending.length){notice(t('Connexion requise.'));return}
    logEditor(a||data.today,b?Number(b):undefined);return;
  }
  if(action==='session'){sessionEditor(a);return}
  if(action==='log-plan'||action==='log-custom'){
    selected=a;
    if(action==='log-plan')planEditor();else customEditor();
    return;
  }
  if(action==='reset-plan'){
    if(await request('reset_plan')){modal.close();render();notice(t('Programme mis à jour.'))}
    return;
  }
  if(action==='clear-log'){
    const d=day(a);
    show(t('Supprimer la séance')+' ?',`<p><strong>${label(a,{day:'numeric',month:'long',year:'numeric'})} · ${shortTime(d.elapsed)}</strong></p>
      <p>${t('Toutes les saisies et la durée seront effacées. Le programme reste inchangé.')}</p>
      <button type="button" class="danger" id="confirm-clear">${t('Supprimer')}</button>${btn('close',t('Annuler'),'secondary')}`);
    $('#confirm-clear').onclick=async()=>{
      if(await request('clear_session',{date:a,ids:d.entries.map(e=>e.id),routines:routines(a).map(r=>r.id),elapsed:d.elapsed})){
        modal.close();render();notice(t('Journal mis à jour.'));
      }
    };
    return;
  }
  if(action==='delete-routine'){
    show(t('Supprimer cette saisie ?'),btn('remove-routine:'+a+':'+b,t('Supprimer'),'danger')+btn('close',t('Annuler'),'secondary'));return;
  }
  if(action==='remove-routine'){
    if(await request('remove_routine',{date:a,id:Number(b)})){modal.close();render()}
    return;
  }
  if(action==='delete'){
    show(t('Supprimer cette saisie ?'),btn('remove:'+a+':'+b,t('Supprimer'),'danger')+btn('close',t('Annuler'),'secondary'));return;
  }
  if(action==='remove'){
    if(await request('remove',{date:a,id:Number(b)})){modal.close();if(page==='work')refreshLog();else render()}
    return;
  }
  if(action==='finish'){
    if(day().treadmill){
      show(t('Cardio en cours'),`<p>${t('Enregistre ou annule le cardio avant de terminer.')}</p>
        ${btn('review-run',icon('check')+t('Vérifier le cardio'),'primary')}
        ${btn('cancel',t('Annuler le chrono'),'secondary')}
        ${btn('close',t('Continuer'),'link continue')}`);
      return;
    }
    const d=day(),flow=workoutFlow(program(),d.current,d.entries,cardio);
    const stat=(value,name)=>`<div><b>${value}</b><small>${t(name)}</small></div>`;
    show(t('Terminer la séance ?'),`<div class="finish-stats">
      ${stat(duration(elapsed(d)),'Durée')}
      ${stat(new Set(d.entries.map(e=>e.machine)).size,'Exercices')}
      ${stat(d.entries.filter(e=>!cardio(e.machine)).length,'Séries')}</div>
      ${flow.finished<program().length?btn('work-list',icon('list',17)+t('Mes exercices')+' · '+flow.finished+' / '+program().length+icon('next',16),'link'):''}
      ${btn('confirm',icon('check',18)+t('Terminer et voir le journal'),'primary')}
      ${btn('finish-stretch',t('Terminer et s’étirer'),'secondary')}
      ${btn('close',t('Continuer'),'link continue')}`);return;
  }
  if((action==='confirm'||action==='finish-stretch')&&await request('finish')){
    drafts.clear();clearDraft();clearPreWorkoutTarget();modal.close();go('history');
    if(action==='finish-stretch')offerRoutine();
  }
}
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-go]');
  if(button?.dataset.go.startsWith('metric:')){
    const [,id,index]=button.dataset.go.split(':');
    button.closest('.trend').innerHTML=exerciseTrend(id,index==='1');return;
  }
  if(button?.dataset.go==='curve'){
    const trend=button.closest('.exercise-log').querySelector('.trend');
    trend.hidden=!trend.hidden;
    button.setAttribute('aria-expanded',String(!trend.hidden));return;
  }
  if(!button||button.hasAttribute('aria-busy'))return;
  // A second tap can land on the newly rendered set or next-machine action.
  if(button.closest('.work-inputs')&&e.detail&&performance.now()<lockUntil &&
     /^(set|cardio|skip|open|finish)(:|$)/.test(button.dataset.go))return;
  const action=handle(...button.dataset.go.split(':'));
  if(!busy||!button.matches('.primary,.secondary,.danger'))return action;
  // Give network writes a visible state without flashing for fast local actions.
  const waiting=setTimeout(()=>button.setAttribute('aria-busy','true'),200);
  try{await action}
  finally{clearTimeout(waiting);button.removeAttribute('aria-busy')}
});
app.addEventListener('focusin',e=>{
  if(e.target.dataset.field)e.target.select();
});
app.addEventListener('keydown',e=>{
  if(e.target.id==='kg'&&e.key==='Enter'){
    e.preventDefault();
    readWeight(e.target);
    if(e.target.reportValidity())e.target.blur();
  }
});
document.addEventListener('input',e=>{
  const input=e.target;
  if(input.id==='kg')readWeight(input);
  else if(input.dataset.field)draft[input.dataset.field]=input.value===''?'':Number(input.value);
  if(input.dataset.field)saveDraft();
  if(input.id==='focus-machine'){focusMachine=input.value;render();return}
  if(input.dataset.side!==undefined){
    photoDates[Number(input.dataset.side)]=input.value;
    photoDates.sort();render();return;
  }
  if(input.id==='search'){term=input.value;$('#tiles').innerHTML=tiles()}
  if(input.id==='exercise-search'){
    for(const choice of modal.querySelectorAll('.choices .choice')){
      choice.hidden=!clean(choice.textContent).includes(clean(input.value.trim()));
    }
    $('.choices').scrollTop=0;
    $('#no-choice').hidden=Boolean($('.choices .choice:not([hidden])'));
  }
  if(input.matches('.choices input[type=checkbox]')&&$('#selected-count')){
    $('#selected-count').textContent=modal.querySelectorAll('.choices input:checked').length;
  }
  if(input.id==='range'){range=input.value;$('#tiles').innerHTML=tiles()}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return;
  tick();
  const paris=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date(currentTime()));
  if(navigator.onLine&&pending.length)reconnect();
  if(navigator.onLine&&paris!==data.today && !active() && !modal.open)location.reload();
});
document.addEventListener('error',event=>{
  const img=event.target;
  if(img instanceof HTMLImageElement && img.dataset.fallback){
    img.src=img.dataset.fallback;delete img.dataset.fallback;return;
  }
  if(img instanceof HTMLImageElement && img.src.includes('machines/')){
    img.removeAttribute('src');img.alt=img.alt||t('Machines');
  }
},true);
settings(()=>{render()});
$('#chevron').innerHTML=icon('down',15);
if(active()){selected=active();page='work';initDraft()}
render();
setInterval(tick,500);
startSync();
function offerUpdate(){
  if(!updateAvailable||page==='work'||$('#app-update'))return;
  const banner=document.createElement('div');
  banner.id='app-update';banner.setAttribute('role','status');
  banner.innerHTML=`<span>${t('Nouvelle version disponible')}</span><button class="primary" type="button">${t('Actualiser')}</button><button class="square" type="button" aria-label="${t('Fermer')}">${icon('close',17)}</button>`;
  document.body.append(banner);
  banner.querySelector('.primary').onclick=()=>location.reload();
  banner.querySelector('.square').onclick=()=>{updateAvailable=false;banner.remove()};
}
if('serviceWorker' in navigator){
  const controlled=Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!controlled||!navigator.onLine)return;
    updateAvailable=true;offerUpdate();
  });
  navigator.serviceWorker.register('/sw.js').catch(()=>{});
}

function progress(){
  const trained=[...new Set(Object.keys(data.days).sort().reverse().flatMap(k=>day(k).entries.map(e=>e.machine)))];
  if(!trained.includes(focusMachine))focusMachine=trained[0];
  const body=progressTab==='body';
  const m=focusMachine;
  let chart='';
  if(m){
    const isRun=cardio(m),unit=isRun?'km':'kg';
    const points=seriesFor(data,m,isRun);
    const record=points.reduce((best,p)=>p.value>best.value?p:best);
    chart=`<select id="focus-machine" aria-label="${t('Machines')}">${trained.map(id=>`<option value="${id}" ${id===m?'selected':''}>${model(id)} · ${t(series(id))}</option>`).join('')}</select>
      ${graph(points,unit,label,t(isRun?'Distance par jour':'Charge max par séance'))}
      <div class="best row">${icon('trophy',26)}<div class="grow">${t('Record personnel')}<small>${label(record.date,{day:'numeric',month:'short',year:'numeric'})}</small></div><b>${record.value} ${unit}</b></div>`;
  } else chart=`<div class="empty">${icon('bars',36)}<h2>${t('Prêt pour ton premier record ?')}</h2><p>${t('Valide une série pour commencer ta courbe.')}</p>${btn('calendar',t('Voir mon programme'),'primary')}</div>`;
  return `<div class="welcome row"><h1>${t('Progrès')}</h1>${btn('export',icon('download',16)+'CSV','secondary','CSV')}</div>
    <div class="switcher">${btn('progress-tab:lifts',t('Performances'),body?'':'chosen')}${btn('progress-tab:body',t('Corps & photos'),body?'chosen':'')}</div>
    ${body?bodyProgress():`<div class="insights">
    <section class="panel insight">${chart}</section>
    <div><section class="panel insight"><h2>${t('Badges')}</h2><div class="badges">${badges(data.days)}</div></section>
    ${stats()}</div></div>`}`;
}
function bodyProgress(){
  const items=data.measurements||[];

  const pics=items.filter(e=>e.photo).map(e=>e.date);
  if(photoDates.length!==2||!photoDates.every(k=>pics.includes(k)))photoDates=[pics[0],pics.at(-1)];
  const compare=pics.length?photoDates.slice(0,Math.min(pics.length,2)).map((date,i)=>`<div>
    <select aria-label="${t(i?'Après':'Avant')}" data-side="${i}">${pics.map(k=>`<option value="${k}" ${date===k?'selected':''}>${label(k,{day:'numeric',month:'short',year:'numeric'})}</option>`).join('')}</select>
    <img alt="${date}" src="/measurements/${date}/"></div>`).join(''):`<p class="muted">${t('Ajoute deux photos datées pour les comparer.')}</p>`;
  return `<div class="insights">
    ${report(data,reportMode,reportMonth,bodyField,label,btn)}
    <div class="body-aside">
    <section class="panel insight"><div class="row"><h2>${t('Historique')}</h2>${btn('measure:'+data.today,icon('plus',17)+t('Ajouter'),'link')}</div>
    ${items.slice().reverse().map(e=>btn('measure:'+e.date,`<span class="grow">${label(e.date,{day:'numeric',month:'short',year:'numeric'})}
      <small>${[e.kg!=null?e.kg+' kg':'',e.muscle!=null?t('Muscle')+' '+e.muscle+' kg':'',e.fat!=null?t('Masse grasse')+' '+e.fat+' %':''].filter(Boolean).join(' · ')}</small></span>${e.photo?icon('camera',18):''}${icon('next',16)}`,'measurement')).join('')||`<p class="muted">${t('Aucune mesure pour le moment.')}</p>`}</section>
    <section class="panel insight"><h2>${t('Avant / après')}</h2><div class="compare">${compare}</div></section></div></div>`;
}
function measure(date,height=data.height){
  if(!navigator.onLine||pending.length||data.height===undefined){notice(t('Connexion requise.'));return}
  const entry=data.measurements.find(e=>e.date===date);
  show(t('Mes mesures'),`<form id="measure-form">
    <label>${t('Taille du profil (cm)')}<input type="number" step=".01" inputmode="decimal" min=".01" max="299.99" name="height" value="${escape(height??'')}"></label>
    <label>${t('Date')}<input type="date" name="date" max="${data.today}" value="${date}" required></label>
    <label>${t('Poids (kg)')}<input type="number" step=".01" inputmode="decimal" min=".01" max="999.99" name="kg" value="${entry?.kg??''}"></label>
    <label>${t('Masse musculaire (kg)')}<input type="number" step=".01" inputmode="decimal" min=".01" max="999.99" name="muscle" value="${entry?.muscle??''}"></label>
    <label>${t('Masse grasse (%)')}<input type="number" step=".01" inputmode="decimal" min=".01" max="99.99" name="fat" value="${entry?.fat??''}"></label>
    <p class="muted">${t('Muscle et masse grasse facultatifs. Recopie les valeurs de ta balance si elle les fournit.')}</p>
    <label class="picker">${icon('camera')}<span>${t(entry?.photo?'Changer la photo':'Choisir une photo')}</span><input type="file" name="photo" accept="image/*"></label>
    ${entry?.photo?`<label class="choice"><input type="checkbox" name="remove_photo" value="1">${t('Retirer la photo')}</label>`:''}
    <p role="alert"></p>
    <button class="primary" type="submit">${t('Enregistrer')}</button>
    ${entry?btn('delete-measure:'+date,t('Supprimer'),'danger'):''}
    </form>`);
  const form=$('#measure-form');
  form.elements.date.onchange=e=>{if(e.target.value)measure(e.target.value,form.elements.height.value)};
  form.photo.onchange=()=>form.querySelector('.picker span').textContent=form.photo.files[0]?.name||t('Choisir une photo');
  form.onsubmit=async e=>{
    e.preventDefault();
    const payload=new FormData(form);
    const file=form.photo.files[0];
    payload.delete('photo');
    if(file){
      try{payload.set('photo',await resizePhoto(file),'progress.jpg')}
      catch{form.querySelector('[role=alert]').textContent=t('Photo illisible.');return}
    }
    await saveMeasurement(payload);
  };
}
async function resizePhoto(file){
  const url=URL.createObjectURL(file);
  try{
    const preview=new Image();
    preview.src=url;
    await preview.decode();
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,1000/Math.max(preview.naturalWidth,preview.naturalHeight));
    canvas.width=Math.round(preview.naturalWidth*scale);
    canvas.height=Math.round(preview.naturalHeight*scale);
    canvas.getContext('2d').drawImage(preview,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.9));
    if(!blob)throw new Error();
    return blob;
  }finally{URL.revokeObjectURL(url)}
}
async function saveMeasurement(payload){
  if(busy)return;
  busy=true;
  try{
    const res=await fetch('/api/measurements/',{method:'POST',headers:{'X-CSRFToken':$('#logout input').value},body:payload});
    if([401,403].includes(res.status)){location.reload();return}
    const result=await res.json();
    if(!res.ok){
      const error=modal.querySelector('[role=alert]');
      if(error)error.textContent=t(result.error);else notice(t(result.error));
      return;
    }
    data.measurements=result.measurements;
    data.height=result.height;
    photoDates=[];
    if(!payload.has('delete')){
      reportMonth=payload.get('date').slice(0,7);
      reportMode='month';
      bodyField=payload.get('kg')?'kg':payload.get('muscle')?'muscle':payload.get('fat')?'fat':'kg';
    }
    progressTab='body';modal.close();go('progress');
    notice(t('Mesures mises à jour.'));
  }catch{notice(t('Connexion requise.'))}finally{busy=false}
}
function coach(){
  const now=asDate(data.today);
  const monday=new Date(now);monday.setDate(now.getDate()-(now.getDay()+6)%7);
  const labels=Array.from({length:7},(_,i)=>label(key(new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+i)),{weekday:'long'}));
  const recentGoal=Object.keys(data.goals).sort().reverse().find(k=>k<=data.today);
  const cycle=(data.cycles||[]).filter(c=>c.start<=data.today).at(-1);
  const choices={balanced:'Forme générale',muscle:'Musculation',endurance:'Endurance'};
  const initial=cycle?.goal||data.goals[recentGoal]||'muscle';
  const savedWeek=Array.from({length:7},(_,i)=>{
    const date=new Date(monday);date.setDate(date.getDate()+i);
    if(date<now)date.setDate(date.getDate()+7);
    return baseGroup(key(date));
  });
  const hasSavedWeek=Object.keys(data.schedule).length>0;
  const trainingDays=cycle?.days||(hasSavedWeek?savedWeek.flatMap((p,i)=>['rest','run','stretch'].includes(p)?[]:[i]):[0,2,4,6]);
  const offDays=cycle?.off||(hasSavedWeek?savedWeek.map(p=>['rest','run','stretch'].includes(p)?p:'rest'):
    ['rest','rest','rest','stretch','rest','run','rest']);
  show(t('Ma semaine'),`<p class="muted">${t('Coche les jours d’entraînement. Les autres jours, choisis ta récupération.')}</p>
    <select id="goal" aria-label="${t('Objectif')}">${Object.entries(choices).map(([v,n])=>`<option value="${v}" ${v===initial?'selected':''}>${t(n)}</option>`).join('')}</select>
    <div class="coach">${labels.map((n,i)=>{
      return `<div class="coach-day"><label class="choice"><input type="checkbox" value="${i}" ${trainingDays.includes(i)?'checked':''}><span class="grow cap">${n}</span><small></small></label>
        <select class="off-choice" aria-label="${t('Récupération')} · ${n}">${['rest','run','stretch'].map(p=>`<option value="${p}" ${p===offDays[i]?'selected':''}>${t(plans[p][0])}</option>`).join('')}</select></div>`;
    }).join('')}</div>
    <p class="muted">${t('Les séances se décalent sur les jours cochés, même la semaine suivante.')}</p>
    ${btn('week',t('Appliquer la semaine'),'primary')}`);
  const preview=()=>{
    const checked=[...modal.querySelectorAll('.coach input:checked')].map(e=>Number(e.value));
    const off=[...modal.querySelectorAll('.off-choice')].map(e=>e.value);
    const week=suggestedWeek($('#goal').value,checked,off);
    modal.querySelectorAll('.coach-day').forEach((row,i)=>{
      const on=checked.includes(i);
      row.querySelector('small').textContent=on?t(plans[week[i]][0]):'';
      row.querySelector('.off-choice').hidden=on;
    });
    return {week,days:checked,off};
  };
  preview();
  modal.querySelectorAll('.coach input,.off-choice').forEach(e=>e.onchange=preview);
  $('#goal').onchange=preview;
  modal.querySelector('[data-go=week]').onclick=async()=>{
    if(await request('week',{...preview(),goal:$('#goal').value,date:data.today})){
      modal.close();selected=data.today;go('calendar');notice(t('Programme mis à jour.'));
    }
  };
}
function alternatives(m,all=false){
  const normalize=id=>machines[id][0].toLowerCase().replace(/^iso-lateral /,'');
  const score=id=>Number(favorite(id))*10 + Number(normalize(id)===normalize(m))*5
    - Number(normalize(id).includes('bench')&&!normalize(m).includes('bench'));
  const pool=all||!gym?Object.keys(machines):[...gymIds];
  const options=pool.filter(id=>id!==m&&!program().includes(id)&&machines[id][1]===machines[m][1])
    .sort((a,b)=>score(b)-score(a));
  show(t('Machine occupée ?'),`<p class="muted">${t('Même groupe musculaire')} · ${t(machines[m][1])}</p>
    <div class="choices">${options.map(id=>btn('swap:'+m+':'+id,`${pic(id)}<span class="grow">${model(id)}<small>${t(series(id))}</small></span>${icon('next',16)}`,'exercise')).join('')||t('Aucune machine trouvée.')}</div>
    ${page==='work'?btn('work-list',icon('list',17)+t('Mes exercices'),'secondary'):''}
    ${gym?btn('alternatives:'+m+(all?'':':all'),t(all?'Ma salle':'Tout le catalogue'),'secondary'):''}`);
}


}
