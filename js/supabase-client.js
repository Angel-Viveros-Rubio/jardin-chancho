import {CONFIG} from './config.js';
import {storage} from './storage.js';
export async function createClient(){
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm');
 return createClient(CONFIG.supabaseUrl,CONFIG.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
}
export class SupabaseAdapter {
 constructor(client){this.client=client;this.demo=false;this.base=Date.now();this.monotonic=performance.now();}
 now(){return new Date(this.base+performance.now()-this.monotonic);}
 async user(){const {data,error}=await this.client.auth.getUser();if(error||!data.user)return null;return data.user;}
 async membership(userId){
  const {data,error}=await this.client.from('garden_members').select('role').eq('garden_id',CONFIG.gardenId).eq('user_id',userId).maybeSingle();
  if(error)throw new Error('No pudimos comprobar tu acceso. Revisa la conexión e inténtalo de nuevo.');
  return data?.role??null;
 }
 watchIdentity(listener){
  const {data}=this.client.auth.onAuthStateChange((_event,session)=>listener(session?.user??null));
  return ()=>data.subscription.unsubscribe();
 }
 async login(email,password){const {data,error}=await this.client.auth.signInWithPassword({email,password});if(error)throw new Error('No se pudo iniciar sesión. Revisa tu correo y contraseña.');return data.user;}
 async logout(){const user=await this.user();if(user){storage.remove(`bloom:cache:${user.id}`);storage.remove(`bloom:queue:${user.id}`);}await this.client.auth.signOut();}
 async rpc(name,args={}){const {data,error}=await this.client.rpc(`bloom_${name}`,{p_garden:CONFIG.gardenId,...args});if(error){if(error.code==='PGRST301'||error.status===401)throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.');const e=new Error(error.message||'No se pudo guardar.');e.code=error.code;throw e;}return data;}
 async snapshot(visit=false){const s=await this.rpc('snapshot',{p_visit:visit});this.base=Date.parse(s.server_now);this.monotonic=performance.now();return s;}
 care(kind,id,day){return this.rpc('care',{p_kind:kind,p_request:id,p_day:day});}
 saveEvent(event){return this.rpc('save_event',{p_event:event});}
 deleteEvent(id){return this.rpc('delete_event',{p_id:id});}
 openEvent(id){return this.rpc('open_event',{p_id:id});}
 favorite(id,value){return this.rpc('favorite',{p_id:id,p_value:value});}
 message(type,body,id,eventId=null){return this.rpc('send_message',{p_id:id,p_type:type,p_body:body,p_event:eventId});}
 equip(item){return this.rpc('equip',{p_item:item});}
 addPhrase(category,text){return this.rpc('add_phrase',{p_category:category,p_text:text});}
 addDate(month,day,title,message){return this.rpc('add_date',{p_month:month,p_day:day,p_title:title,p_message:message});}
 settings(letter,probability){return this.rpc('settings',{p_letter:letter,p_probability:probability});}
 discover(key,title,body){return this.rpc('discover',{p_key:key,p_title:title,p_body:body});}
 subscribe(fn,onStatus){
  this.channel=this.client.channel('garden-'+CONFIG.gardenId).on('postgres_changes',{event:'*',schema:'public',table:'garden_signals',filter:`garden_id=eq.${CONFIG.gardenId}`},fn).subscribe(status=>onStatus?.(status==='SUBSCRIBED'?'live':'polling'));
  return ()=>this.client.removeChannel(this.channel);
 }
 async upload(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880)throw new Error('Usa PNG, JPG o WebP de hasta 5 MB.');
  const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type];const path=`${CONFIG.gardenId}/${crypto.randomUUID()}.${ext}`;
  const {error}=await this.client.storage.from(CONFIG.bucket).upload(path,file,{contentType:file.type,upsert:false});if(error)throw new Error('No se pudo subir la imagen. Revisa Storage y los permisos.');return path;
 }
 async imageURL(path){const {data,error}=await this.client.storage.from(CONFIG.bucket).createSignedUrl(path,300);if(error)throw new Error('La imagen no está disponible.');return data.signedUrl;}
 close(){if(this.channel)this.client.removeChannel(this.channel);}
}
