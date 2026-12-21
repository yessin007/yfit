import {t,settings} from './i18n.js';
const error=document.querySelector('[role=alert]');
const message=error?.textContent;
function render(){
  document.querySelector('h1').textContent=t('Ahla, Yessin')+' !';
  document.querySelector('#password-label').textContent=t('Mot de passe');
  document.querySelector('#submit').textContent=t('Se connecter');
  if(error)error.textContent=t(message);
}
settings(render);
render();
