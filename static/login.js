import {t,settings} from './i18n.js';
const error=document.querySelector('[role=alert]');
const message=error?.textContent;
const register=document.querySelector('.auth-card').dataset.mode==='register';
function render(){
  const copy={
    '#auth-headline':'Chaque séance compte.',
    '#auth-subhead':'Ton programme, tes machines et tes progrès au même endroit.',
    '#auth-step-one':'Choisis ta séance',
    '#auth-step-two':'Suis tes progrès',
    '#auth-private':'TON ESPACE PRIVÉ',
    '#auth-welcome':register?'Crée ton compte':'Bon retour !',
    '#auth-help':register?'Ton programme et ton journal restent privés.':'Connecte-toi pour retrouver ta séance.',
    '#auth-footnote':register?'Déjà un compte ?':'Pas encore de compte ?',
    '#auth-switch':register?'Se connecter':'Créer un compte'
  };
  for(const [selector,key] of Object.entries(copy))document.querySelector(selector).textContent=t(key);
  document.querySelector('#username-label').textContent=t('Identifiant');
  document.querySelector('#password-label').textContent=t('Mot de passe');
  if(register)document.querySelector('#confirm-label').textContent=t('Confirme le mot de passe');
  document.querySelector('#submit').textContent=t(register?'Créer mon compte':'Se connecter');
  if(error)error.textContent=t(message);
}
settings(render);
render();
