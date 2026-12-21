// Stable machine IDs, in training order. Each title describes the focus of a variant.
export const collections={
  chest:[
    ['Duo express','chest arm_extension'],
    ['Presse & écartés','chest pec arm_extension'],
    ['Développé incliné','pure_incline_chest_press pure_chest_press pure_seated_dip'],
    ['Amplitude & dips','pure_wide_chest_press hammer_super_fly hammer_seated_dip select_triceps_extension'],
    ['Trois angles','hs_il_incline_press hs_il_horizontal_bench_press hs_il_decline_chest_press mts_il_triceps_extension']
  ],
  pull:[
    ['Duo express','lat_machine biceps'],
    ['Tirages croisés','back low_row biceps'],
    ['Épaisseur du dos','pure_t_bar_row upper_back pure_biceps'],
    ['Largeur du dos','pure_pulldown pure_pullover pulley hammer_seated_biceps'],
    ['Dos complet','artis_vertical_traction artis_low_row artis_lower_back select_biceps_curl']
  ],
  legs:[
    ['Bases jambes','leg curl leg_extension'],
    ['Focus quadriceps','pure_hack_squat pure_leg_extension pure_seated_calf'],
    ['Chaîne postérieure','pure_hip_thrust prone_leg_curl pure_rear_kick pure_calf'],
    ['Hanches & cuisses','pure_belt_squat adductor abductor curl'],
    ['Jambes complètes','pure_linear_leg_press leg_extension curl pure_hip_thrust hammer_seated_calf_raise']
  ],
  shoulders:[
    ['Duo express','shoulder total_abdominal'],
    ['Deltoïdes latéraux','delts_machine reverse_fly total_abdominal rotary_torso'],
    ['Presse & rotation','pure_shoulder_press abdominal_crunch rotary_torso'],
    ['Arrière des épaules','artis_rear_delt_row hammer_lateral_raise artis_total_abdominal'],
    ['Épaules complètes','shoulder delts_machine reverse_fly total_abdominal rotary_torso']
  ],
  full:[
    ['Les essentiels','leg chest back'],
    ['Haut & bas','pure_hack_squat shoulder low_row abdominal_crunch'],
    ['Focus fessiers','pure_hip_thrust pure_incline_chest_press lat_machine abductor'],
    ['Tirage & poussée','artis_leg_press artis_chest_press artis_low_row artis_shoulder_press artis_total_abdominal'],
    ['Circuit complet','leg curl chest pulley delts_machine rotary_torso']
  ]
};
export const stretches=['legs','hips','posterior','floor','stretch'];
export const warmFor=group=>['chest','pull','shoulders'].includes(group)?'upper':group==='legs'?'lower':'warm';
export const workouts=Object.entries(collections).flatMap(([group,items])=>
  items.map(([name,list],i)=>({id:group+i,group,name,ids:list.split(' ')})));
export function matchWorkout(day){
  if(!day.machines)return;
  return workouts.find(w=>w.group===day.plan&&w.ids.length===day.machines.length&&
    w.ids.every((id,i)=>day.machines[i]===id));
}
