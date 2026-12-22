// Stable machine IDs, in training order. All presets use equipment from training/gym.py.
export const collections={
  chest:[
    ['Duo express','chest rope_pushdown'],
    ['Presse & écartés','chest pec rope_pushdown'],
    ['Développé incliné','pure_olympic_incline_bench pec rope_pushdown'],
    ['Presse & dips','hs_il_horizontal_bench_press parallel_dips pec'],
    ['Banc plat & incliné','pure_olympic_flat_bench pure_olympic_incline_bench rope_pushdown']
  ],
  pull:[
    ['Duo express','back pure_biceps'],
    ['Tirages croisés','back low_row pure_biceps'],
    ['Épaisseur du dos','pure_row reverse_fly dumbbell_curl'],
    ['Largeur du dos','hs_il_front_lat_pulldown low_row dumbbell_curl'],
    ['Dos complet','pure_pulldown pure_row reverse_fly pure_biceps']
  ],
  legs:[
    ['Bases jambes','leg prone_leg_curl leg_extension'],
    ['Focus quadriceps','hammer_v_squat leg_extension prone_leg_curl'],
    ['Chaîne postérieure','prone_leg_curl pure_rear_kick abductor'],
    ['Hanches & cuisses','smith_squat adductor abductor prone_leg_curl'],
    ['Jambes complètes','pure_linear_leg_press leg_extension prone_leg_curl pure_rear_kick adductor']
  ],
  shoulders:[
    ['Duo express','shoulder hammer_abdominal_oblique_crunch'],
    ['Deltoïdes latéraux','hammer_lateral_raise reverse_fly hammer_abdominal_oblique_crunch rotary_torso'],
    ['Presse & rotation','pure_shoulder_press hammer_abdominal_oblique_crunch rotary_torso'],
    ['Arrière des épaules','hs_il_shoulder_press reverse_fly hammer_abdominal_oblique_crunch'],
    ['Épaules complètes','shoulder hammer_lateral_raise reverse_fly hammer_abdominal_oblique_crunch rotary_torso']
  ],
  full:[
    ['Les essentiels','leg chest back'],
    ['Haut & bas','hammer_v_squat shoulder low_row hammer_abdominal_oblique_crunch'],
    ['Focus fessiers','pure_linear_leg_press pure_chest_press pure_pulldown pure_rear_kick abductor'],
    ['Tirage & poussée','smith_squat hs_il_horizontal_bench_press pure_row pure_shoulder_press hammer_abdominal_oblique_crunch'],
    ['Circuit complet','leg prone_leg_curl chest low_row hammer_lateral_raise rotary_torso']
  ]
};
export const stretches=['legs','hips','posterior','floor','stretch'];
// A custom date can keep an unrelated weekly plan, so use the actual exercises first.
export function warmFor(group,muscles=[]){
  const has=(...parts)=>parts.some(part=>muscles.includes(part));
  const legs=has('Jambes','Quadriceps','Ischios','Mollets','Fessiers','Adducteurs');
  const push=has('Pectoraux','Triceps'),pull=has('Dos','Biceps','Avant-bras');
  const shoulders=has('Épaules','Cou'),core=has('Abdos','Obliques');
  if(has('Corps entier')||((legs||has('Cardio'))&&(push||pull||shoulders)))return 'warm';
  if(legs||has('Cardio'))return core?'lowerCore':legs?'lower':'cardioWarm';
  if(push&&pull)return core?'upperCore':'upper';
  if(push)return core?'pushCore':shoulders?'pushWarm':'chestWarm';
  if(pull)return core?'pullCore':'pullWarm';
  if(shoulders)return core?'shoulderCore':'shoulderWarm';
  if(core)return 'coreWarm';
  return ({push:'pushWarm',chest:'chestWarm',pull:'pullWarm',shoulders:'shoulderCore',
    core:'coreWarm',legs:'lower',cardio:'cardioWarm'})[group]||'warm';
}
export const workouts=Object.entries(collections).flatMap(([group,items])=>
  items.map(([name,list],i)=>({id:group+i,group,name,ids:list.split(' ')})));
export function matchWorkout(day){
  if(!day.machines)return;
  return workouts.find(w=>w.group===day.plan&&w.ids.length===day.machines.length&&
    w.ids.every((id,i)=>day.machines[i]===id));
}

// The targets guide navigation only. Extra sets are always available.
export function workoutFlow(order,current,entries,cardio){
  const count=new Map();
  for(const {machine} of entries)count.set(machine,(count.get(machine)||0)+1);
  const target=id=>cardio(id)?1:3;
  const logged=id=>count.get(id)||0;
  const complete=id=>logged(id)>=target(id);
  const index=order.indexOf(current);
  const next=order.slice(index+1).concat(order.slice(0,index+1)).find(id=>id!==current&&!complete(id));
  return {next,logged,target,complete,finished:order.filter(complete).length};
}
