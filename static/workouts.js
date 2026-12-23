// Stable machine IDs, in training order. All presets use equipment from training/gym.py.
export const collections={
  chest:[
    ['Les bases','chest pec pure_chest_press rope_pushdown parallel_dips'],
    ['Presse & écartés','chest pec hs_il_horizontal_bench_press rope_pushdown parallel_dips'],
    ['Développé incliné','pure_olympic_incline_bench pec chest rope_pushdown parallel_dips'],
    ['Presse & dips','hs_il_horizontal_bench_press pure_chest_press pec parallel_dips rope_pushdown'],
    ['Banc plat & incliné','pure_olympic_flat_bench pure_olympic_incline_bench pure_decline_bench rope_pushdown parallel_dips']
  ],
  pull:[
    ['Les bases','back low_row pure_row pure_biceps dumbbell_curl'],
    ['Tirages croisés','back pure_pulldown low_row pure_biceps dumbbell_curl'],
    ['Épaisseur du dos','pure_row low_row back dumbbell_curl pure_biceps'],
    ['Largeur du dos','hs_il_front_lat_pulldown pure_pulldown back dumbbell_curl pure_biceps'],
    ['Dos complet','pure_pulldown pure_row hs_il_front_lat_pulldown pure_biceps dumbbell_curl']
  ],
  legs:[
    ['Bases jambes','leg leg_extension hammer_v_squat prone_leg_curl abductor'],
    ['Focus quadriceps','hammer_v_squat leg_extension pure_linear_leg_press prone_leg_curl pure_rear_kick'],
    ['Chaîne postérieure','leg smith_squat leg_extension prone_leg_curl pure_rear_kick'],
    ['Hanches & cuisses','smith_squat leg_extension adductor abductor prone_leg_curl'],
    ['Jambes complètes','pure_linear_leg_press leg_extension hammer_v_squat pure_rear_kick abductor']
  ],
  shoulders:[
    ['Les bases','shoulder hammer_lateral_raise hs_il_shoulder_press hammer_abdominal_oblique_crunch rotary_torso'],
    ['Deltoïdes latéraux','hammer_lateral_raise reverse_fly pure_shoulder_press hammer_abdominal_oblique_crunch rotary_torso'],
    ['Presse & rotation','pure_shoulder_press shoulder hs_il_shoulder_press hammer_abdominal_oblique_crunch rotary_torso'],
    ['Arrière des épaules','hs_il_shoulder_press reverse_fly hammer_lateral_raise hammer_abdominal_oblique_crunch rotary_torso'],
    ['Épaules complètes','shoulder hammer_lateral_raise reverse_fly hammer_abdominal_oblique_crunch rotary_torso']
  ],
  full:[
    ['Les essentiels','leg chest back shoulder hammer_abdominal_oblique_crunch'],
    ['Haut & bas','hammer_v_squat shoulder low_row pure_biceps hammer_abdominal_oblique_crunch'],
    ['Focus fessiers','pure_linear_leg_press pure_chest_press pure_pulldown pure_rear_kick abductor'],
    ['Tirage & poussée','smith_squat hs_il_horizontal_bench_press pure_row pure_shoulder_press hammer_abdominal_oblique_crunch'],
    ['Circuit complet','leg prone_leg_curl chest low_row hammer_lateral_raise']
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
