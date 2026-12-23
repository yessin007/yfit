import {t} from './i18n.js';
import {icon} from './icons.js';

// One half per view. Mirroring keeps both sides of each muscle selectable.
const outline='M0 2Q17 2 16 21L17 23 14 31 10 38 11 47Q16 52 33 55Q48 56 50 76L51 89Q56 99 55 113Q62 122 63 139L67 158 72 169 71 181 65 188 60 185 61 174 57 178 56 172 59 161Q48 142 47 127L45 118Q38 108 36 95L30 116 29 136Q37 158 38 181L35 205 30 228Q37 257 30 281L26 310 33 322 41 330Q42 337 27 335L14 331 13 311 9 278Q3 259 11 232L7 213 1 173 0 170Z';
const shared=[
  ['Cou','M1 43L9 37 10 49 25 55 6 57 1 54Z'],
  ['Avant-bras','M46 118Q59 113 61 137L66 159 60 161Q48 144 46 118Z'],
  ['Avant-bras','M53 119Q59 127 63 156L59 146Z']
];
const front=[
  ['Épaules','M26 56Q48 53 49 84Q39 70 26 56Z'],
  ['Pectoraux','M1 62Q9 55 25 57Q31 62 39 75Q32 86 13 87Q1 87 1 77Z'],
  ['Triceps','M48 84Q56 92 54 113L49 115 45 100Z'],
  ['Biceps','M39 77Q51 82 48 101L44 115Q34 104 36 91Z'],
  ['Obliques','M14 89Q24 89 32 83L28 103 16 110Z'],
  ['Obliques','M16 111L29 104Q26 117 27 132L12 144Z'],
  ...[0,1,2].map((n)=>['Abdos',`M1 ${89+n*13}q7 -2 11 0l1 9q-5 3 -12 1Z`]),
  ['Abdos','M1 128Q9 126 13 128L9 143 1 151Z'],
  ['Adducteurs','M2 157L24 140Q14 166 8 201Q2 184 2 157Z'],
  ['Quadriceps','M28 140Q42 171 31 208Q29 220 25 224Q19 210 20 189Z'],
  ['Quadriceps','M27 143Q17 188 19 211L14 225Q4 204 15 176Z'],
  ['Jambes','M14 228Q21 225 28 226L27 239Q22 242 17 241Z'],
  ['Mollets','M28 241Q35 259 25 293L21 308 22 266Z'],
  ['Mollets','M16 243L20 258 15 296Q7 263 16 243Z']
];
const back=[
  ['Dos','M1 56L11 46Q15 52 32 56L18 70Q9 75 1 88Z'],
  ['Épaules','M31 57Q48 55 49 82L36 76 24 68Z'],
  ['Dos','M21 70Q25 78 35 78L32 97Q17 111 12 124Q5 117 2 91Z'],
  ['Dos','M2 95Q6 121 11 126L26 112 27 136Q14 135 3 154Z'],
  ['Triceps','M37 78Q54 79 53 111L45 116Q36 105 37 78Z'],
  ['Fessiers','M2 153Q19 130 29 141Q39 151 35 172L26 178Q7 176 2 167Z'],
  ['Ischios','M4 174Q9 178 19 179Q20 207 15 223Q9 213 4 174Z'],
  ['Ischios','M21 180Q33 176 36 174Q35 212 24 226Q20 222 17 214Z'],
  ['Mollets','M15 232Q5 255 14 274L20 267Q24 247 15 232Z'],
  ['Mollets','M24 233Q37 244 29 272L22 282 21 265Z'],
  ['Mollets','M17 277L23 287 18 309Z']
];
const groups=[
  ['Bras',['Avant-bras','Biceps','Triceps']],
  ['Haut du corps',['Pectoraux','Épaules','Dos','Cou']],
  ['Tronc',['Abdos','Obliques']],
  ['Bas du corps',['Jambes','Quadriceps','Ischios','Fessiers','Adducteurs','Mollets']],
  ['Autres',['Cardio','Corps entier']]
];
function figure(paths,x,highlight){
  const half=`<path class="silhouette" d="${outline}"/>`+[...shared,...paths].map(([key,d])=>
    `<path data-zone="${key}" class="${highlight.includes(key)?'lit':''}" d="${d}"/>`).join('');
  return `<g transform="translate(${x} 0)">${half}<g transform="scale(-1 1)">${half}</g><ellipse class="silhouette" stroke="none" cy="21" rx="8" ry="18"/></g>`;
}
export function bodies(highlight){
  return `<svg viewBox="0 0 310 340" aria-hidden="true">${figure(back,75,highlight)}${figure(front,235,highlight)}</svg>`;
}
export function musclePicker(show, current, count, apply){
  const chosen=new Set(current);
  show(t('Groupes musculaires'),`<div class="muscle-scroll">
    <div class="row"><small>${t('Touche une ou plusieurs zones')}</small>
      <button class="link" id="unpick">${t('Effacer')}</button></div>
    <div class="body-map">${bodies(current)}</div>
    <div class="body-caption"><span>${t('Dos')}</span><span>${t('Face')}</span></div>
    <div id="picked"></div>
    ${groups.map(([name,parts],i)=>`<section><div class="row"><strong>${t(name)}</strong>
      <button class="link" data-all="${i}"></button></div>
      ${parts.map(p=>`<button class="part" data-part="${p}">${p==='Cardio'?icon('heart',32):bodies(p==='Corps entier'?groups.flatMap(g=>g[1]):[p])}
        <span>${t(p)}</span><b>${icon('check',16)}</b></button>`).join('')}</section>`).join('')}
    </div><button id="apply-muscles" class="primary"></button>`);
  const root=document.querySelector('#modal');
  const update=()=>{
    root.querySelectorAll('.body-map [data-zone]').forEach(p=>p.classList.toggle('lit',chosen.has(p.dataset.zone)));
    root.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',chosen.has(b.dataset.part)));
    root.querySelectorAll('[data-all]').forEach(b=>b.textContent=t(groups[b.dataset.all][1].every(p=>chosen.has(p))?'Effacer':'Tout sélectionner'));
    root.querySelector('#picked').textContent=[...chosen].map(t).join(' · ')||t('Tous les muscles');
    root.querySelector('#apply-muscles').textContent=t('Appliquer')+' · '+count([...chosen]);
  };
  function toggle(p){if(chosen.has(p))chosen.delete(p);else chosen.add(p);update()}
  root.querySelector('.body-map').onclick=e=>{
    const nearby=[[0,0],[0,4],[-4,0],[4,0],[0,-4],[-7,0],[7,0]];
    for(const [x,y] of nearby){
      const el=document.elementFromPoint(e.clientX+x,e.clientY+y);
      if(el?.dataset.zone&&el.closest('.body-map')){toggle(el.dataset.zone);break}
    }
  };
  root.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>toggle(b.dataset.part));
  root.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{
    const parts=groups[b.dataset.all][1],all=parts.every(p=>chosen.has(p));
    parts.forEach(p=>all?chosen.delete(p):chosen.add(p));update();
  });
  root.querySelector('#unpick').onclick=()=>{chosen.clear();update()};
  root.querySelector('#apply-muscles').onclick=()=>{root.close();apply([...chosen])};
  update();
}
