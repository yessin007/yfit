import {demonstration} from './exercise-view.js';
import {t,language} from './i18n.js';
import {icon} from './icons.js';

export const names={warm:'Échauffement',stretch:'Stretching',legs:'Étirements express',
  hips:'Mobilité des hanches',posterior:'Chaîne postérieure',floor:'Étirements au sol',
  upper:'Échauffement',lower:'Échauffement'};
const warm=[
  [180,'Marche sur place','March in place','Emchi fi blastek',
    'Balance les bras au rythme de tes pas.','Swing your arms with each step.','7arrek ydik m3a kol 5atwa.'],
  [60,'Talons devant','Heel taps','Talonnette',
    'Pose un talon devant toi, pointe levée. Alterne les pieds.','Tap one heel forward with toes up. Alternate feet.','7ot ka3bek l9oddem, swab3ek lfou9. Baddel sa9ik.'],
  [30,'Montées de genoux','Knee lifts','Tal3et errokba',
    'Garde le dos droit et lève un genou après l’autre.','Stand tall and lift alternate knees.','5alli dhahrek droit w talla3 rokba ba3d rokba.'],
  [45,'Cercles d’épaules','Shoulder rolls','Dawwer ktefek',
    'Marche doucement. Roule les épaules vers l’avant puis vers l’arrière.','Walk slowly. Roll your shoulders forward, then back.','Emchi bchwaya. Dawwer ktefek l9oddem w ba3d lteli.'],
  [45,'Petites flexions','Shallow knee bends','Flexions sghar',
    'Pieds largeur des épaules, fléchis légèrement les genoux puis remonte.','Feet shoulder-width apart, bend your knees slightly and stand up.','Sa9ik 9add ktefek. Ethni rkebek chwaya w otla3.']
];
const calves=['Mollets','Calves','Mollet',
  'Face au mur, recule un pied. Garde son talon au sol et plie le genou avant.','Face a wall. Step one foot back, heel down, and bend the front knee.','9odem 7it, rajja3 sa9 lteli. Ka3bek fel 9a3a w ethni rokbet el 9oddem.'];
const thighs=['Quadriceps','Quads','9oddem el fakhth',
  'En appui au mur, rapproche doucement le talon de la fesse. Genoux côte à côte.','Use a wall for support. Draw your heel gently toward your seat, knees together.','Esned 3al 7it. 9arreb ka3bek lel warrka bchwaya, rkebek m3a b3adhhom.'];
const glutes=['Fessiers','Glutes','Fessiers',
  'Sur le dos, pose une cheville sur le genou opposé. Ramène la cuisse vers toi.','Lie on your back, cross one ankle over the other knee and draw that thigh in.','Or9od 3la dhahrek, 7ot ka3bek 3la rokbet el sa9 lo5ra w 9arrebha lik.'];
const hamstrings=['Ischios','Hamstrings','Teli el fakhth',
  'Allongé sur le dos, lève une jambe et soutiens la cuisse avec les mains.','Lie on your back, raise one leg and support the thigh with both hands.','Or9od 3la dhahrek, talla3 sa9 w esned fakhthek b ydik.'];
const both=move=>['Gauche','Droite'].map(side=>[20,...move,side]);
const quick=[...both(calves),...both(thighs)];
const butterfly=[20,'Papillon','Butterfly','Papillon',
  'Assis, dos droit, joins les plantes des pieds et relâche les genoux.','Sit tall, soles together, and let your knees relax outward.','O93od dhahrek droit, lassa9 sa9ik w sayyeb rkebek.'];
const stretch=[...quick,butterfly,...both(glutes),...both(hamstrings)];
const guideSteps={
  'Marche sur place':['march','Jambes'],'Talons devant':['heels','Jambes'],
  'Montées de genoux':['knees','Quadriceps'],'Cercles d’épaules':['roll','Épaules'],
  'Petites flexions':['bend','Quadriceps'],'Mollets':['wall','Mollets'],
  'Quadriceps':['quadStretch','Quadriceps'],'Papillon':['butterfly','Adducteurs'],
  'Fessiers':['gluteStretch','Fessiers'],'Ischios':['hamStretch','Ischios']
};
const sessions={
  warm,stretch,legs:quick,
  upper:[warm[0],warm[3],warm[1],warm[3]],
  lower:[warm[0],warm[1],warm[2],warm[4]],
  hips:[butterfly,...both(glutes),...both(thighs)],
  posterior:[...both(calves),...both(hamstrings),...both(glutes)],
  floor:[butterfly,...both(hamstrings),...both(glutes)]
};
const clock=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
const local=(step,index)=>step[index+({fr:0,en:1,tn:2})[language()]];
const title=step=>local(step,1)+(step[7]?' · '+t(step[7]):'');
const advice=()=>'<small>'+t('Bouge sans forcer. Arrête en cas de douleur.')+'</small>';
export function routineInfo(kind){
  const steps=sessions[kind];
  return {
    duration:clock(steps.reduce((n,s)=>n+s[0],0)),
    muscles:[...new Set(steps.map(step=>guideSteps[step[1]][1]))].map(t),
    steps:steps.map(step=>({name:title(step),time:clock(step[0]),muscle:t(guideSteps[step[1]][1])}))
  };
}
export function routineDemo(kind,i){
  const step=sessions[kind][i], [guide,group]=guideSteps[step[1]];
  return demonstration([step[1],group],'',guide,step[7]==='Gauche'?1:step[7]?-1:0)+
    '<p>'+local(step,4)+'</p>';
}
export function routinePicker(show,start,skip,warmKind='warm'){
  const kinds=skip?[warmKind]:['stretch','legs','hips','posterior','floor'];
  show(t(skip?names.warm:names.stretch),`<p>${t(skip?'Avant de commencer':'Après un effort, muscles chauds')}</p>`+
    kinds.map(kind=>`<button class="routine-choice" data-routine="${kind}">
      <span><strong>${t(names[kind])}</strong><small>${sessions[kind].length} ${t('étapes')} · ${clock(sessions[kind].reduce((n,s)=>n+s[0],0))}</small></span>${icon('play',20)}</button>`).join('')+
    (skip?`<button id="skip-warm" class="secondary">${t('Passer l’échauffement')}</button>`:''));
  document.querySelectorAll('[data-routine]').forEach(b=>b.onclick=()=>start(b.dataset.routine));
  if(skip)document.querySelector('#skip-warm').onclick=skip;
}

// The next exercise waits for a tap so changing positions never counts as a hold.
export function runRoutine(kind,show,save,skip){
  const steps=sessions[kind],modal=document.querySelector('#modal');
  let index=0,done=0,remaining=steps[0][0]*1000,end=Date.now()+remaining;
  const left=()=>end?Math.max(0,end-Date.now()):remaining;
  function paint(){
    const step=steps[index],ms=left();
    show(t(names[kind]),`<div class="routine">
      <div class="step-dots">${steps.map((s,i)=>`<i class="${i<=index?'filled':''}"></i>`).join('')}</div>
      <small>${index+1} / ${steps.length}</small><h2>${title(step)}</h2>
      ${routineDemo(kind,index)}
      <b id="routine-clock">${clock(Math.ceil(ms/1000))}</b>
      ${advice()}
      ${steps[index+1]?`<small class="up-next">${t('Suivant')} · ${title(steps[index+1])}</small>`:''}
      ${ms?`<button class="secondary" id="routine-pause">${t(end?'Pause':'Reprendre')}</button>`:''}
      <button class="primary" id="routine-next">${t(index+1===steps.length?'Terminer':'Suivant')}${icon('next',16)}</button>
      ${skip?`<button class="link" id="skip-warm">${t('Passer l’échauffement')}</button>`:''}
    </div>`);
    const pause=modal.querySelector('#routine-pause');
    if(pause)pause.onclick=()=>{
      remaining=left();end=end?0:Date.now()+remaining;paint();
    };
    if(skip)modal.querySelector('#skip-warm').onclick=()=>{clearInterval(timer);skip()};
    modal.querySelector('#routine-next').onclick=async e=>{
      const total=done+step[0]*1000-left();
      if(index+1===steps.length){
        e.currentTarget.disabled=true;
        clearInterval(timer);
        await save(names[kind]===names.warm?'warm':kind,Math.round(total/1000));
        return;
      }
      done=total;index++;
      remaining=steps[index][0]*1000;end=Date.now()+remaining;
      paint();
    };
  }
  const timer=setInterval(()=>{
    if(!modal.open||!modal.querySelector('#routine-clock')){clearInterval(timer);return}
    if(!end)return;
    const ms=left();
    if(!ms){end=remaining=0;paint()}
    else modal.querySelector('#routine-clock').textContent=clock(Math.ceil(ms/1000));
  },250);
  modal.addEventListener('close',()=>clearInterval(timer),{once:true});
  paint();
}
