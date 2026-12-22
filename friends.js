/* Hanafuda Play Online — friends, chat, presence (Google accounts only).
   Data goes through security-definer RPCs; RLS lets each player read only their own rows. */
(function(){
const O=()=>window.HPO_ON;
let lastErr='',me=null,cl=null,LIST=[],PRES={},chan=null,rt=null,status='online',hb=0,ready=null,subs=[];
const emit=(t,d)=>subs.forEach(f=>{try{f(t,d)}catch(e){}});
const rpc=async(fn,args)=>{const c=await O().client();const{data,error}=await c.rpc(fn,args||{});if(error)throw new Error(error.message);return data};
const lsget=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};

async function start(){const u=O()&&O().user();if(!u){stop();return}
 if(me&&me.id===u.id&&ready)return ready;
 if(me)stop(true);me={id:u.id};
 ready=(async()=>{cl=await O().client();
  const p=await rpc('me_upsert',{p_name:lsget('hpo-name','')||u.first||u.name||'Pemain',p_avatar:u.gphoto||null});me={...me,...p};O().setAv(me.id,me.avatar);
  await refresh();
  /* incoming messages + friendship changes */
  rt=cl.channel('fr-'+me.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'recipient=eq.'+me.id},p=>{const m=p.new;refresh().then(()=>emit('msg',m))})
   .on('postgres_changes',{event:'*',schema:'public',table:'friendships',filter:'a=eq.'+me.id},()=>refresh())
   .on('postgres_changes',{event:'*',schema:'public',table:'friendships',filter:'b=eq.'+me.id},()=>refresh())
   .subscribe();
  /* who is online: one shared presence channel, keyed by user id only */
  chan=cl.channel('hpo-presence',{config:{presence:{key:me.id}}});
  const sync=()=>{const s=chan.presenceState(),o={};for(const k in s){const x=s[k];o[k]=x.some(y=>y.st==='playing')?'playing':'online'}PRES=o;emit('presence',PRES)};
  chan.on('presence',{event:'sync'},sync).subscribe(st=>{if(st==='SUBSCRIBED')chan.track({st:status})});
  clearInterval(hb);hb=setInterval(()=>{if(document.visibilityState==='visible')rpc('me_touch').catch(()=>{})},60000);
  lastErr='';emit('ready',me);return me})().catch(e=>{me=null;ready=null;lastErr=e.message||String(e);emit('error',lastErr);throw e});
 return ready}
function stop(quiet){const was=!!me;clearInterval(hb);try{if(cl&&rt)cl.removeChannel(rt);if(cl&&chan)cl.removeChannel(chan)}catch(e){}rt=chan=null;me=null;LIST=[];PRES={};ready=null;if(was&&!quiet)emit('list',LIST)}
async function refresh(){if(!me)return LIST;try{LIST=((await rpc('friends_list'))||[]).map(f=>({...f,avatar:O().avShow(f.avatar)}));emit('list',LIST)}catch(e){emit('error',e.message)}return LIST}
function setStatus(s){if(s===status)return;status=s;if(chan)chan.track({st:s}).catch(()=>{})}
async function history(other){const c=await O().client();
 const{data,error}=await c.from('messages').select('*').or(`and(sender.eq.${me.id},recipient.eq.${other}),and(sender.eq.${other},recipient.eq.${me.id})`).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(80);
 if(error)throw new Error(error.message);return(data||[]).reverse()}
const send=(to,body)=>rpc('msg_send',{p_to:to,p_kind:'text',p_body:body,p_meta:null});
const invite=(to,meta)=>rpc('msg_send',{p_to:to,p_kind:'invite',p_body:'',p_meta:meta});
const endInvite=(to,ref,why)=>rpc('msg_send',{p_to:to,p_kind:'invite_end',p_body:'',p_meta:{ref,why}});
async function saveName(n){if(!me)return;const u=O().user();try{const p=await rpc('me_upsert',{p_name:n,p_avatar:(u&&u.gphoto)||null});me={...me,...p}}catch(e){}}

window.HPO_FR={start,stop,refresh,setStatus,history,send,invite,endInvite,saveName,
 me:()=>me&&me.pid?me:null,err:()=>lastErr,retry:()=>{lastErr='';return start()},list:()=>LIST,presence:id=>PRES[id]||null,
 add:code=>rpc('friend_add',{p_code:code}).then(r=>{refresh();return r}),
 profile:o=>rpc('profile_get',{p_id:(o&&o.pid)||null,p_uid:(o&&o.uid)||null}).then(p=>p&&{...p,avatar:O().avShow(p.avatar)}),
 avatar:()=>rpc('me_avatar'),
 setAvatar:sel=>rpc('me_avatar_set',{p_sel:sel}).then(u=>{if(me){me.avatar=u;O().setAv(me.id,u)}return u}),
 reportAvatar:(id,url)=>rpc('avatar_report',{p_uid:id}).then(r=>{O().avHide(url);refresh();return r}),
 avatarAdmin:(act,uid,path)=>rpc('avatar_admin',{p_act:act||'list',p_uid:uid||null,p_path:path||null}),
 saveProfile:o=>rpc('me_profile_set',{p_bio:o.bio??null,p_privacy:o.privacy??null,p_showcase:o.showcase??null,p_stats:o.stats??null}).then(()=>{if(me){for(const k of['bio','privacy','showcase'])if(o[k]!=null)me[k]=o[k]}}),
 act:(k,m)=>rpc('activity_add',{p_kind:k,p_meta:m}),
 respond:(id,ok)=>rpc('friend_respond',{p_other:id,p_accept:ok}).then(refresh),
 remove:id=>rpc('friend_remove',{p_other:id}).then(refresh),
 block:id=>rpc('friend_block',{p_other:id}).then(refresh),
 read:id=>rpc('msg_read',{p_other:id}).then(refresh).catch(()=>{}),
 on:f=>{subs.push(f);return()=>{subs=subs.filter(x=>x!==f)}}};
/* follow the Google session */
function follow(){if(!O())return;O().on(u=>{if(u)start().catch(()=>{});else stop()});if(O().user())start().catch(()=>{})}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>setTimeout(follow,0));else setTimeout(follow,0);
addEventListener('pagehide',()=>{if(me)try{rpc('me_touch')}catch(e){}});
})();
