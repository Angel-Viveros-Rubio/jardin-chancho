import {connect} from './service.js';
import {toast,modeLink,hydrateIcons} from './ui.js';
export async function requireSession(adapter,admin=false){
 if(adapter.demo){document.querySelectorAll('[data-mode-label]').forEach(e=>e.textContent='DEMO · solo este navegador');return;}
 const user=await adapter.user();if(!user){location.replace('login.html'+(admin?'?next=admin':''));throw new Error('Inicia sesión para entrar.');}
}
export async function loginPage(){
 hydrateIcons();
 const adapter=await connect();
 document.querySelector('[data-mode-label]').textContent=adapter.demo?'MODO DEMO · sin conexión real':'TU JARDÍN PRIVADO';
 document.querySelector('#demo-options').hidden=!adapter.demo;
 document.querySelector('#credentials').hidden=adapter.demo;
 for(const input of document.querySelectorAll('#credentials input'))input.required=!adapter.demo;
 document.querySelector('#login-form').addEventListener('submit',async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{
  const form=new FormData(e.target);const role=form.get('role')||'player';await adapter.login(form.get('email'),form.get('password'),role);
  const admin=adapter.demo?role==='admin':new URLSearchParams(location.search).get('next')==='admin';
  location.href=modeLink(admin?'admin.html':'index.html',adapter.demo);
 }catch(err){toast(err.message);}finally{btn.disabled=false;}});
}
if(document.body.dataset.page==='login')loginPage().catch(e=>toast(e.message));
