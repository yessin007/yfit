import {t} from './i18n.js';
import {icon} from './icons.js';
import {motion} from './motions.js';

export function demonstration(machine,photo,guide,side=0){
  const [name,group]=machine;
  const kind=guide||motion(name,group);
  const target=kind==='crossover'?'Pectoraux':group==='Cardio'?kind==='armBike'?'Épaules':'Jambes':group;
  return `<exercise-loop data-side="${side}" data-kind="${kind}" data-muscle="${group}">
    <div class="stage" role="img" aria-label="${t('Exemple de mouvement')} · ${t(target)}"></div>
    <div class="machine-photo" hidden>${photo}</div>
    <div class="demo-meta"><span>3D</span><strong>${t(target)}</strong></div>
    <div class="demo-buttons">
      <button class="switch-photo" ${guide?'hidden':''} aria-label="${t('Photo de la machine')}">${icon('camera')}</button>
      <button class="turn-avatar" aria-label="${t('Pivoter')}">↻</button>
      <button class="play-avatar" aria-label="${t('Pause')}"></button>
      <button class="expand-avatar" aria-label="${t('Agrandir')}" aria-pressed="false">${icon('expand')}</button>
    </div>
    <small class="example">${t('Exemple de mouvement')}</small>
  </exercise-loop>`;
}

class ExerciseLoop extends HTMLElement{
  async connectedCallback(){
    const select=q=>this.querySelector(q);
    const photo=select('.switch-photo'),play=select('.play-avatar'),turn=select('.turn-avatar');
    const expand=select('.expand-avatar'),stage=select('.stage');
    const size=big=>{
      this.classList.toggle('expanded',big);
      expand.setAttribute('aria-pressed',String(big));
      expand.setAttribute('aria-label',t(big?'Vue normale':'Agrandir'));
      expand.innerHTML=icon(big?'collapse':'expand');
      if(big)this.scrollIntoView({block:'center',behavior:'instant'});
    };
    const toggle=showPhoto=>{
      if(showPhoto)size(false);
      expand.hidden=showPhoto;
      select('.stage').hidden=showPhoto;
      select('.machine-photo').hidden=!showPhoto;
      select('.demo-meta').hidden=select('.example').hidden=turn.hidden=play.hidden=showPhoto;
      photo.innerHTML=showPhoto?'3D':icon('camera');
      photo.setAttribute('aria-label',t(showPhoto?'Exemple de mouvement':'Photo de la machine'));
    };
    try{
      const {animate}=await import('./athlete.js');
      if(!this.isConnected)return;
      const player=this.player=animate(select('.stage'),this.dataset.kind,this.dataset.muscle,Number(this.dataset.side));
      const sync=()=>{
        play.setAttribute('aria-label',t(player.paused?'Reprendre':'Pause'));
        play.innerHTML=player.paused?icon('play',17):'<i></i><i></i>';
      };
      play.onclick=()=>{player.pause();sync()};
      turn.onclick=()=>player.turn();
      expand.onclick=()=>size(!this.classList.contains('expanded'));
      let start=null;
      stage.onpointerdown=e=>{
        if(!e.isPrimary)return;
        stage.setPointerCapture(e.pointerId);start=e.clientX;
      };
      stage.onpointermove=e=>{
        if(start===null||!e.isPrimary)return;
        player.turn((start-e.clientX)*Math.PI/stage.clientWidth);
        start=e.clientX;
      };
      stage.onlostpointercapture=()=>{start=null};
      photo.onclick=()=>toggle(!select('.stage').hidden);
      sync();
    }catch(error){
      if(photo.hidden){this.hidden=true;return}
      toggle(true);
      photo.hidden=true;
      const note=select('.example');
      note.hidden=false;note.textContent=t('3D indisponible');
      console.warn('YFit 3D',error);
    }
  }
  disconnectedCallback(){this.player?.destroy()}
}
customElements.define('exercise-loop',ExerciseLoop);
