import {demonstration} from './exercise-view.js';
import {t,language} from './i18n.js';
import {icon} from './icons.js';

export const names={warm:'Échauffement',stretch:'Stretching',legs:'Étirements express',
  hips:'Mobilité des hanches',posterior:'Chaîne postérieure',floor:'Étirements au sol',
};
const lower=[
  [180,'Marche sur place','March in place','Emchi fi blastek',
    'Balance les bras au rythme de tes pas.','Swing your arms with each step.','7arrek ydik m3a kol 5atwa.'],
  [60,'Talons devant','Heel taps','Talonnette',
    'Pose un talon devant toi, pointe levée. Alterne les pieds.','Tap one heel forward with toes up. Alternate feet.','7ot ka3bek l9oddem, swab3ek lfou9. Baddel sa9ik.'],
  [30,'Montées de genoux','Knee lifts','Tal3et errokba',
    'Garde le dos droit et lève un genou après l’autre.','Stand tall and lift alternate knees.','5alli dhahrek droit w talla3 rokba ba3d rokba.'],
  [45,'Petites flexions','Shallow knee bends','Flexions sghar',
    'Pieds largeur des épaules, fléchis légèrement les genoux puis remonte.','Feet shoulder-width apart, bend your knees slightly and stand up.','Sa9ik 9add ktefek. Ethni rkebek chwaya w otla3.']
];
const rolls=[60,'Cercles d’épaules','Shoulder rolls','Dawwer ktefek',
  'Pieds fixes, bras relâchés, dessine de petits cercles avec tes épaules.','Keep your feet still and arms relaxed. Roll your shoulders in small circles.','Thabbet sa9ik, sayyeb ydik w dawwer ktefek bchwaya.'];
const circles=[60,'Cercles de bras','Arm circles','Dawwer ydik',
  'Écarte les bras et fais de petits cercles sans hausser les épaules.','Stretch your arms out to the sides and make small circles with relaxed shoulders.','7ell ydik 3al jnab w dawwerhom bchwaya, bla ma talla3 ktefek.'];
const reach=[60,'Élévations des bras','Arm raises','Talla3 ydik',
  'Monte les bras devant toi, sans charge, puis redescends doucement.','Raise both arms in front of you without weights, then lower slowly.','Talla3 ydik l9oddem bla poids w habbethom bchwaya.'];
const open=[60,'Ouvertures de bras','Chest openers','7ell ydik',
  'Bras devant la poitrine, ouvre-les sur les côtés puis rapproche-les.','Start with your arms in front of your chest, open them out to the sides and return.','Ydik 9odem sadrek, 7ellhom 3al jnab w rajja3hom.'];
const row=[60,'Tirages sans charge','Unweighted rows','Tirage bla poids',
  'Ramène les coudes vers les côtes en rapprochant les omoplates, puis tends les bras.','Draw your elbows toward your ribs, squeeze your shoulder blades together, then reach forward.','Jib mraf9ek ljnabek w 9arreb ktefek lteli, ba3d modd ydik.'];
const elbows=[60,'Flexions de coudes','Elbow bends','Ethni mraf9ek',
  'Garde les coudes près du corps. Plie et déplie les bras sans charge.','Keep elbows near your sides. Bend and straighten your arms without weights.','Khalli mraf9ek 9rab lbadnek. Ethni w modd ydik bla poids.'];
const presses=[60,'Poussées sans charge','Unweighted presses','Presse bla poids',
  'Depuis la poitrine, tends les bras devant toi et reviens doucement.','Press your hands forward from chest height and slowly bring them back.','Men 9odem sadrek, modd ydik w rajja3hom bchwaya.'];
const turns=[60,'Rotations du buste','Torso turns','Dawwer badnek',
  'Garde le bassin stable et tourne doucement le buste de chaque côté.','Keep your hips still and gently turn your torso from side to side.','Thabbet wrekek w dawwer badnek bchwaya limin w lisar.'];
const curls=[60,'Enroulements du buste','Standing curls','Ethni badnek',
  'Debout, rapproche légèrement les côtes du bassin et redresse-toi.','Standing upright, gently draw your ribs toward your hips, then straighten up.','Wenti we9ef, 9arreb dhla3ek chwaya lwrek w erja3 droit.'];
const warmups={
  shoulderWarm:[rolls,circles,reach,rolls,circles],
  shoulderCore:[rolls,circles,reach,turns,curls],
  pushWarm:[rolls,circles,open,reach,presses],
  chestWarm:[rolls,open,elbows,presses,open],
  pullWarm:[rolls,row,elbows,reach,row],
  upper:[rolls,open,row,elbows,presses],
  upperCore:[rolls,row,presses,turns,curls],
  pushCore:[rolls,open,presses,turns,curls],
  pullCore:[rolls,row,elbows,turns,curls],
  lowerCore:[lower[0],lower[3],turns,curls],
  coreWarm:[turns,curls,turns,curls,turns],
  lower,cardioWarm:[lower[0],lower[1],lower[2],lower[1]],
  warm:[[90,...lower[0].slice(1)],lower[3],rolls,row,turns]
};
for(const kind of Object.keys(warmups))names[kind]=names.warm;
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
  [circles[1]]:['armCircles','Épaules'],[reach[1]]:['armRaise','Épaules'],
  [open[1]]:['openArms','Pectoraux'],[row[1]]:['airRow','Dos'],
  [elbows[1]]:['elbows','Biceps'],[presses[1]]:['airPress','Triceps'],
  [turns[1]]:['torsoTurn','Obliques'],[curls[1]]:['torsoCurl','Abdos'],
  'Quadriceps':['quadStretch','Quadriceps'],'Papillon':['butterfly','Adducteurs'],
  'Fessiers':['gluteStretch','Fessiers'],'Ischios':['hamStretch','Ischios']
};
const sessions={
  ...warmups,stretch,legs:quick,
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
  if(skip){
    const warm=routineInfo(warmKind);
    show(t(names.warm),`<p class="muted">${warm.muscles.join(' · ')} · ${warm.duration}</p>
      <div class="warm-list">${warm.steps.map(step=>`<div class="row"><span>${step.name}</span><small>${step.time}</small></div>`).join('')}</div>
      <button class="primary" data-routine="${warmKind}">${icon('play',16)}${t('Démarrer l’échauffement')}</button>
      <button id="skip-warm" class="link">${t('Passer l’échauffement')}</button>`);
  }else{
    show(t(names.stretch),`<p>${t('Après un effort, muscles chauds')}</p>`+
      ['stretch','legs','hips','posterior','floor'].map(kind=>`<button class="routine-choice" data-routine="${kind}">
        <span><strong>${t(names[kind])}</strong><small>${sessions[kind].length} ${t('étapes')} · ${routineInfo(kind).duration}</small></span>${icon('play',20)}</button>`).join(''));
  }
  document.querySelectorAll('[data-routine]').forEach(b=>b.onclick=()=>start(b.dataset.routine));
  if(skip)document.querySelector('#skip-warm').onclick=skip;
}

// The next exercise waits for a tap so changing positions never counts as a hold.
export function runRoutine(kind,show,save,skip){
  const steps=sessions[kind],modal=document.querySelector('#modal');
  const times=[];
  let index=0,remaining=steps[0][0]*1000,end=Date.now()+remaining;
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
      <div class="routine-actions">
        ${index?'<button id="routine-prev" class="square" aria-label="'+t('Précédent')+'">'+icon('prev',19)+'</button>':''}
        ${ms?`<button class="secondary" id="routine-pause">${t(end?'Pause':'Reprendre')}</button>`:''}
        <button class="primary" id="routine-next">${t(index+1===steps.length?'Terminer':'Suivant')}${icon('next',16)}</button>
      </div>
      ${skip?`<button class="link" id="skip-warm">${t('Passer l’échauffement')}</button>`:''}
    </div>`);
    modal.scrollTop=0;
    const previous=modal.querySelector('#routine-prev');
    if(previous)previous.onclick=()=>{
      // Replay the previous step without double counting its earlier attempt.
      index--;times.length=index;
      remaining=steps[index][0]*1000;end=Date.now()+remaining;paint();
    };
    const pause=modal.querySelector('#routine-pause');
    let resumeDemo=false;
    if(pause)pause.onclick=()=>{
      const demo=modal.querySelector('exercise-loop');
      remaining=left();end=end?0:Date.now()+remaining;
      if(!end)resumeDemo=Boolean(demo.player&&!demo.player.paused);
      if(resumeDemo&&demo.player?.paused===Boolean(end))demo.querySelector('.play-avatar').click();
      pause.textContent=t(end?'Pause':'Reprendre');
    };
    if(skip)modal.querySelector('#skip-warm').onclick=()=>{clearInterval(timer);skip()};
    modal.querySelector('#routine-next').onclick=async e=>{
      times[index]=step[0]*1000-left();
      if(index+1===steps.length){
        const button=e.currentTarget;
        const actions=modal.querySelectorAll('.routine button');
        actions.forEach(action=>action.disabled=true);
        remaining=left();end=0;
        if(pause)pause.textContent=t('Reprendre');
        const total=times.reduce((a,b)=>a+b,0);
        await save(kind in warmups?'warm':kind,Math.round(total/1000));
        if(button.isConnected)actions.forEach(action=>action.disabled=false);
        else clearInterval(timer);
        return;
      }
      index++;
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
  modal.addEventListener('close',()=>{if(!modal.open)clearInterval(timer)},{once:true});
  paint();
}
