import {t} from './i18n.js';
import {icon} from './icons.js';
import {station} from './equipment.js';
import {motion} from './motions.js';
import {poseView} from './pose-view.js';

const rates=[1,1.25,1.5,.75];
let playbackRate=1;

export function demonstration(machine,photo,guide,side=0){
  const [name,group]=machine;
  const kind=guide||motion(name,group);
  const target=kind==='crossover'?'Pectoraux':group==='Cardio'?kind==='armBike'?'Épaules':'Jambes':group;
  return `<exercise-loop data-station="${station(name,machine[2])}" data-side="${side}" data-kind="${kind}" data-muscle="${group}">
    <div class="stage" role="img" aria-label="${t('Exemple de mouvement')} · ${t(target)}"></div>
    <div class="machine-photo" hidden>${photo}</div>
    <div class="demo-meta"><span>3D</span><strong>${t(target)}</strong></div>
    <button type="button" class="demo-speed" aria-label="${t('Vitesse de lecture')}">${playbackRate}×</button>
    <div class="demo-buttons">
      <button class="switch-photo" ${guide?'hidden':''} aria-label="${t('Photo de la machine')}">${icon('camera')}</button>
      <button class="turn-avatar" aria-label="${t('Pivoter')}">${icon('rotate',20)}</button>
      <button class="play-avatar" aria-label="${t('Pause')}"></button>
      <button class="expand-avatar" aria-label="${t('Agrandir')}" aria-pressed="false">${icon('expand')}</button>
    </div>
    <small class="example">${t('Exemple de mouvement')}</small>
  </exercise-loop>`;
}

let webglFailed=false;
class ExerciseLoop extends HTMLElement{
  async connectedCallback(){
    const select=q=>this.querySelector(q);
    const photo=select('.switch-photo'),play=select('.play-avatar'),turn=select('.turn-avatar');
    const expand=select('.expand-avatar'),stage=select('.stage'),speed=select('.demo-speed');
    const size=big=>{
      this.classList.toggle('expanded',big);
      expand.setAttribute('aria-pressed',String(big));
      expand.setAttribute('aria-label',t(big?'Vue normale':'Agrandir'));
      expand.innerHTML=icon(big?'collapse':'expand');
      if(big)this.scrollIntoView({block:'center',behavior:'instant'});
    };
    const toggle=showPhoto=>{
      if(showPhoto)size(false);
      expand.hidden=speed.hidden=showPhoto;
      select('.stage').hidden=showPhoto;
      select('.machine-photo').hidden=!showPhoto;
      select('.demo-meta').hidden=select('.example').hidden=turn.hidden=play.hidden=showPhoto;
      photo.innerHTML=showPhoto?'3D':icon('camera');
      photo.setAttribute('aria-label',t(showPhoto?'Exemple de mouvement':'Photo de la machine'));
    };
    const args=[stage,this.dataset.kind,this.dataset.muscle,Number(this.dataset.side),this.dataset.station];
    const lightweight=()=>{
      if(!this.isConnected)return;
      webglFailed=true;
      this.player?.destroy();
      this.player=poseView(...args);
      this.dataset.renderer='canvas';
      sync();
    };
    const setRate=()=>{
      this.player.rate=playbackRate;
      speed.textContent=playbackRate+'×';
      speed.setAttribute('aria-label',t('Vitesse de lecture')+' · '+speed.textContent);
    };
    const sync=()=>{
      setRate();
      play.setAttribute('aria-label',t(this.player.paused?'Reprendre':'Pause'));
      play.innerHTML=this.player.paused?icon('play',17):'<i></i><i></i>';
    };
    if(webglFailed)lightweight();
    else try{
      const {animate}=await import('./athlete.js');
      if(!this.isConnected)return;
      this.player=animate(...args);
      this.dataset.renderer='webgl';
      this.canvas=stage.querySelector('canvas');
      this.lost=lightweight;
      this.canvas.addEventListener('webglcontextlost',lightweight,{once:true});
    }catch(error){
      if(!this.isConnected)return;
      lightweight();
      console.warn('YFit · Canvas',error);
    }
    speed.onclick=()=>{playbackRate=rates[(rates.indexOf(playbackRate)+1)%rates.length];setRate()};
    play.onclick=()=>{this.player.pause();sync()};
    turn.onclick=()=>this.player.turn();
    expand.onclick=()=>size(!this.classList.contains('expanded'));
    let start=null;
    stage.onpointerdown=e=>{
      if(!e.isPrimary)return;
      stage.setPointerCapture(e.pointerId);start=e.clientX;
    };
    stage.onpointermove=e=>{
      if(start===null||!e.isPrimary)return;
      this.player.turn((start-e.clientX)*Math.PI/stage.clientWidth);
      start=e.clientX;
    };
    stage.onlostpointercapture=()=>{start=null};
    photo.onclick=()=>toggle(!select('.stage').hidden);
    sync();
  }
  disconnectedCallback(){
    this.canvas?.removeEventListener('webglcontextlost',this.lost);
    this.player?.destroy();
  }
}
customElements.define('exercise-loop',ExerciseLoop);
