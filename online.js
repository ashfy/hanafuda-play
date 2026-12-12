/* Hanafuda Play Online — shared Supabase client (guest sign-in + room calls).
   The publishable key is meant to be public; the server checks every move. */
(function(){
const SB_URL='https://kqlqewzwdbbupbewpbye.supabase.co',SB_KEY='sb_publishable_1uCyWBHW5Kt_0ui5abKbWQ_Pok6cx03';
let lib=null,cl=null;
function load(){return lib||(lib=new Promise((res,rej)=>{if(window.supabase)return res(window.supabase);const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';s.onload=()=>res(window.supabase);s.onerror=()=>{lib=null;rej(new Error('Gagal memuat koneksi online. Periksa internetmu.'))};document.head.appendChild(s)}))}
/* ?tab=1 on the page keeps the guest login per browser tab (for testing two players in one browser) */
try{if(/[?&]tab=1/.test(location.search))sessionStorage.setItem('hpo-tab','1')}catch(e){}
const tabOnly=()=>{try{return sessionStorage.getItem('hpo-tab')==='1'}catch(e){return false}};
async function client(){if(cl)return cl;const L=await load();
 cl=L.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'hpo-auth',storage:tabOnly()?sessionStorage:localStorage}});
 const{data}=await cl.auth.getSession();
 if(!data.session){const r=await cl.auth.signInAnonymously();if(r.error){const m=/anonymous/i.test(r.error.message)?'Login tamu belum diaktifkan di server.':r.error.message;throw new Error(m)}}
 return cl}
async function call(body){const c=await client();const{data,error}=await c.functions.invoke('room',{body});
 if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){}throw new Error(m)}
 if(data&&data.error)throw new Error(data.error);return data}
window.HPO_ON={client,call};
})();
