// Supabase Edge Function «game»: ойын ережесі мен құпия карталар ТЕК осында (серверде).
import { createClient } from 'npm:@supabase/supabase-js@2';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const J=(o:any)=>new Response(JSON.stringify(o),{headers:{...cors,'Content-Type':'application/json'}});
const clean=(t:any,n=14)=>String(t||'').replace(/[<>&"'`\\]/g,'').trim().slice(0,n);
const okUrl=(u:any)=>typeof u==='string'&&/^https:\/\/[^\s"'<>`]{1,500}$/.test(u)?u:'';
const mkCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<5;i++)c+=A[Math.floor(rnd()*A.length)];return c};
/* ===== ОЙЫН ЛОГИКАСЫ (клиентпен ортақ) ===== */
const SUITS={S:'♠',H:'♥',D:'♦',C:'♣'},SN={S:'Қарға',H:'Жүрек',D:'Бубна',C:'Шыбық'};
const RANKS=['9','В','Д','К','10','А'],PTS=[0,2,3,4,10,11];
const CFG={SEKA_ASK:false,LEAD_SAME_SUIT:true,TRUMP_CASCADE:false,EXACT50_PENALTY:2,TIE_AS_SEKA:true,ELIM:25,MUST_COVER:false};
const pts=c=>PTS[c.r],isRed=c=>c.s==='H'||c.s==='D',cn=c=>RANKS[c.r]+SUITS[c.s];
function createDeck(){const d=[];for(const s in SUITS)for(let r=0;r<6;r++)d.push({id:s+r,s,r});return d}
function shuffleDeck(d,rnd=Math.random){const a=d.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function canCutCard(cut,tg,tr){if(cut.s===tg.s)return cut.r>tg.r;return cut.s===tr&&tg.s!==tr}
function findValidCutAssignment(tg,hand,tr){const used=new Set(),res=[];
 const go=i=>{if(i===tg.length)return true;for(const c of hand){if(used.has(c.id)||!canCutCard(c,tg[i],tr))continue;used.add(c.id);res[i]=c;if(go(i+1))return true;used.delete(c.id)}return false};
 return go(0)?res:null}
const log=(S,m)=>S.log.push(m);
const active=S=>S.players.map((p,i)=>i).filter(i=>!S.players[i].out&&!S.players[i].sit);
function order(S,from){const a=active(S),k=a.indexOf(from);return a.slice(k).concat(a.slice(0,k))}
function newGame(n,names,rnd=Math.random,prof=[],stake=0){const S={stake,pot:stake*n,players:[],round:1,doublePending:false,log:[],phase:'lead',rnd};
 for(let i=0;i<n;i++)S.players.push({name:names[i]||'Ойыншы '+(i+1),sit:false,played:true,hand:[],won:[],av:(prof[i]&&prof[i].av)||'',coins:(prof[i]?prof[i].coins:1000)-stake,pen:0,wins:0,out:false,roundPts:0,roundPen:0,bonus:false});
 log(S,`Ойын басталды. Ойыншылар саны: ${n}`);dealRound(S);return S}
function dealRound(S){const act=active(S),rnd=S.rnd;S.deck=shuffleDeck(createDeck(),rnd);S.table=[];
 S.players.forEach(p=>{p.hand=[];p.won=[];p.bonus=false;p.played=!p.out&&!p.sit;if(!p.played){p.roundPts=0;p.roundPen=0}});
 for(let k=0;k<4;k++)act.forEach(i=>S.players[i].hand.push(S.deck.shift()));
 const L=S.deck.length,lo=Math.max(1,Math.round(L*.4)),hi=Math.min(L-2,Math.round(L*.6)),k=lo+Math.floor(rnd()*(hi-lo+1)); // колоданың ортасы // колодада бірінші де, соңғы да емес
 S.trumpId=S.deck[k].id;S.trumpSuit=S.deck[k].s;log(S,`— ${S.round}-раунд. Козыр: ${SUITS[S.trumpSuit]} ${SN[S.trumpSuit]}`);
 const st=determineStarter(S);S.T={leader:st};S.phase='lead';validateState(S)}
function determineTrump(){}
function determineStarter(S){let best=null,bi=-1;active(S).forEach(i=>S.players[i].hand.forEach(c=>{if(c.s===S.trumpSuit&&(!best||c.r<best.r)){best=c;bi=i}}));
 if(bi<0){const a=active(S);bi=a[Math.floor(S.rnd()*a.length)];log(S,`Козыр жоқ, бірінші жүруші кездейсоқ: ${S.players[bi].name}`)}
 else log(S,`Бірінші жүреді: ${S.players[bi].name} (ең кіші козыр ${cn(best)})`);return bi}
function validateState(S){const ids=[...S.deck];S.players.forEach(p=>{ids.push(...p.hand,...p.won)});S.table.forEach(t=>ids.push(...t.cards));
 const u=new Set(ids.map(c=>c.id));if(ids.length!==24||u.size!==24)throw new Error('Карталар жиынтығы бұзылды: '+ids.length+'/'+u.size)}
function maxLead(S,p){let m=S.players[p].hand.length;active(S).forEach(i=>{if(i!==p&&S.players[i].hand.length>0)m=Math.min(m,S.players[i].hand.length)});return m}
const actor=S=>S.phase==='lead'?S.T.leader:S.phase==='respond'?S.T.queue[S.T.qi]:-1;
function take(S,p,ids){const h=S.players[p].hand;if(new Set(ids).size!==ids.length)return null;const cs=ids.map(id=>h.find(c=>c.id===id));return cs.some(c=>!c)?null:cs}
function remove(S,p,cs){S.players[p].hand=S.players[p].hand.filter(c=>!cs.includes(c))}
function playCards(S,p,ids){if(S.phase!=='lead'||p!==S.T.leader)return{err:'Қазір сіздің кезегіңіз емес.'};
 const cs=take(S,p,ids);if(!cs||!cs.length)return{err:'Кемінде 1 карта таңдаңыз.'};
 if(CFG.LEAD_SAME_SUIT&&new Set(cs.map(c=>c.s)).size>1)return{err:'Сека болса, секадағы ойыншыларға айып жоқ, қалғандарына кәдімгі айып жазылады (карта алмаса — 6) және олардан келесі секаға қосылатыны сұралады. Келесі раундты секадағы және келіскен ойыншылар ойнайды, айып екі еселенеді; бас тартқан раундты өткізеді, қосымша айып алмайды. Бір жүріспен тек бір мастьтағы карталарды жүруге болады.'};
 const mx=maxLead(S,p);if(cs.length>mx)return{err:`Қарсыластардың қолында карта аз: ең көбі ${mx} карта жүре аласыз.`};
 remove(S,p,cs);S.table.push({p,kind:'lead',cards:cs});S.T.lead=cs;S.T.target=cs;S.T.lastCutter=null;
 S.T.queue=order(S,p).slice(1).filter(i=>S.players[i].hand.length>0);S.T.qi=0;
 log(S,`${S.players[p].name} жүрді: ${cs.map(cn).join(' ')}`);S.phase='respond';return after(S)}
function coverCards(S,p,ids){if(S.phase!=='respond'||p!==actor(S))return{err:'Қазір сіздің кезегіңіз емес.'};
 const cs=take(S,p,ids),n=S.T.target.length;if(!cs||cs.length!==n)return{err:`Дәл ${n} карта таңдаңыз.`};
 if(!findValidCutAssignment(S.T.target,cs,S.trumpSuit))return{err:'Бұл карталар жүргізілген карталарды кесе алмайды (бір мастьта үлкенірек немесе козыр керек).'};
 remove(S,p,cs);S.table.push({p,kind:'cover',cards:cs});S.T.target=cs;S.T.lastCutter=p;S.T.qi++;
 log(S,`${S.players[p].name} кесті: ${cs.map(cn).join(' ')}`);return after(S)}
function putDown(S,p,ids){if(S.phase!=='respond'||p!==actor(S))return{err:'Қазір сіздің кезегіңіз емес.'};
 const n=S.T.target.length;if(CFG.MUST_COVER&&findValidCutAssignment(S.T.target,S.players[p].hand,S.trumpSuit))return{err:'Сізде кесуге болатын карталар бар — кесу керек.'};
 const cs=take(S,p,ids);if(!cs||cs.length!==n)return{err:`Жабық қою үшін дәл ${n} карта таңдаңыз.`};
 remove(S,p,cs);S.table.push({p,kind:'down',cards:cs});S.T.qi++;log(S,`${S.players[p].name} кесе алмады, ${n} картаны жабық қойды`);return after(S)}
function visibleTable(S,viewer){return S.table.map(t=>t.kind==='down'?{p:t.p,kind:'down',n:t.cards.length}:{p:t.p,kind:t.kind,cards:t.cards})}
function after(S){if(S.T.qi>=S.T.queue.length)resolveTrick(S);validateState(S);return{ok:true}}
function resolveTrick(S){const col=S.T.lastCutter!==null?S.T.lastCutter:S.T.leader,pile=S.table.flatMap(t=>t.cards);
 S.players[col].won.push(...pile);log(S,`${S.players[col].name} ${pile.length} картаны жинады (жабық карталар ашылды: ${S.table.filter(t=>t.kind==='down').flatMap(t=>t.cards).map(cn).join(' ')||'жоқ'})`);
 S.table=[];drawCards(S,col);
 const nx=order(S,col).find(i=>S.players[i].hand.length>0);
 if(nx===undefined)return finishRound(S);S.T={leader:nx};S.phase='lead'}
function drawCards(S,from){const ord=order(S,from);let prog=true;
 while(S.deck.length&&prog){prog=false;for(const i of ord){const p=S.players[i];if(S.deck.length&&p.hand.length<4){const c=S.deck.shift();p.hand.push(c);prog=true;
  if(c.id===S.trumpId){if(S.deck.length){S.trumpSuit=S.deck[0].s;S.trumpId=CFG.TRUMP_CASCADE?S.deck[0].id:null;log(S,`Козыр картасы алынды. Жаңа козыр: ${SUITS[S.trumpSuit]} ${SN[S.trumpSuit]}`)}else{S.trumpId=null;log(S,`Козыр картасы алынды, колода бос: козыр ${SUITS[S.trumpSuit]} қалады`)}}}}}
 if(S.deck.length===0&&!S.deckEmptyLogged){S.deckEmptyLogged=true;log(S,'Колода таусылды')}}
function detectSeka(p){const m=Math.max(...p),top=p.filter(x=>x===m).length;return top===2||(top>2&&CFG.TIE_AS_SEKA)}
function calculateRoundScores(S){const act=active(S).map(i=>S.players[i]);return{pts:act.map(p=>p.won.reduce((a,c)=>a+pts(c),0)),cnt:act.map(p=>p.won.length)}}
function computeRound(S,p,cnt,ans={}){const n=p.length,m=Math.max(...p),seka=detectSeka(p),act=active(S);let pens=p.map(()=>0),w=-1;
 const mul=i=>S.doublePending?2:1,th={3:40,4:30}[n];
 const base=(x,i)=>cnt[i]===0?6:n===2?(x>50?2:x<50?4:CFG.EXACT50_PENALTY):(x>=th?2:4);
 if(!seka){w=p.indexOf(m);pens=p.map((x,i)=>i===w?0:base(x,i)*mul(i))}
 else pens=p.map((x,i)=>x<m?base(x,i):0);
 return{seka,w,pens}}
function commitRound(S,p,cnt,ans={}){const ai=active(S),act=ai.map(i=>S.players[i]),r=computeRound(S,p,cnt,ans);S.phase='roundEnd';
 log(S,`Раунд аяқталды. Ұпайлар: ${act.map((a,i)=>a.name+' '+p[i]).join(', ')}`);
 if(r.seka){S.doublePending=true;log(S,'СЕКА! Секадағы ойыншыларға айып жоқ, қалғандарына кәдімгі айып жазылды. Келесі раундты секадағы және келіскен ойыншылар ойнайды, айып ×2')}
 else{if(S.doublePending)log(S,'Айып ұпайлары екі еселенді');S.doublePending=false}
 act.forEach((a,i)=>{a.roundPts=p[i];a.roundPen=r.pens[i];a.pen+=r.pens[i];a.bonus=false;if(r.pens[i])log(S,`${a.name}: +${r.pens[i]} айып (жалпы ${a.pen})`)});
 if(r.w>=0){const w=act[r.w];w.wins++;log(S,`Раунд жеңімпазы: ${w.name}`);applyFourAcesBonus(S,w)}
 eliminatePlayers(S);
 if(r.seka){const top=Math.max(...p);S.askList=S.phase==='gameEnd'?[]:ai.filter((gi,i)=>ai.length>=3&&p[i]<top&&!S.players[gi].out)}else{S.askList=[];S.players.forEach(q=>{q.sit=false})}
 return r}
function applyFourAcesBonus(S,w){if(S.round>=2&&w.won.filter(c=>c.r===5).length===4){w.pen=Math.max(0,w.pen-2);w.bonus=true;log(S,`${w.name}: төрт туз бонусы (−2 айып, жалпы ${w.pen})`)}}
function eliminatePlayers(S){S.players.forEach(p=>{if(!p.out&&p.pen>=CFG.ELIM){p.out=true;log(S,`${p.name} ойыннан шықты (айып ${p.pen})`)}});
 const al=S.players.filter(p=>!p.out);if(al.length<2){S.phase='gameEnd';S.champ=al[0];al[0].coins+=S.pot;log(S,`Ойын жеңімпазы: ${al[0].name}`)}}
function finishRound(S){const r=calculateRoundScores(S);return commitRound(S,r.pts,r.cnt)}
function startNextRound(S){if(S.phase!=='roundEnd')return;
 if(S.askList&&S.askList.length){S.phase='sekaAsk';S.pending={list:S.askList,i:0};S.askList=[];log(S,'Келесі раундтағы секаға қосылатын ойыншылар анықталады');return}
 S.round++;S.deckEmptyLogged=false;dealRound(S)}
function answerSeka(S,join){const d=S.pending;if(S.phase!=='sekaAsk')return;const gi=d.list[d.i];
 if(!join)S.players[gi].sit=true;log(S,`${S.players[gi].name}: келесі секаға ${join?'қосылады':'қосылмайды (раундты өткізеді, қосымша айып жоқ)'}`);d.i++;
 if(d.i>=d.list.length){S.pending=null;S.phase='roundEnd';startNextRound(S)}}

function viewFor(S,seat){const V=JSON.parse(JSON.stringify(S)),ph=()=>({id:'?',s:'S',r:0}),reveal=S.phase==='roundEnd'||S.phase==='sekaAsk'||S.phase==='gameEnd';
 V.players.forEach((p,i)=>{if(i!==seat){p.hand=p.hand.map(ph);if(!reveal)p.won=p.won.map(ph)}});
 V.trumpIn=S.trumpId?((S.deck.findIndex(c=>c.id===S.trumpId)+1)||0):0;delete V.trumpId;V.deck=S.deck.map(ph);
 V.table.forEach(t=>{if(t.kind==='down')t.cards=t.cards.map(ph)});V.me=seat;delete V.uids;return V}
function applyAction(S,seat,a){try{const ids=Array.isArray(a.ids)?a.ids.slice(0,4).map(String):[];let r;
 if(a.action==='play')r=playCards(S,seat,ids);else if(a.action==='cover')r=coverCards(S,seat,ids);else if(a.action==='putdown')r=putDown(S,seat,ids);
 else if(a.action==='seka'){if(S.phase!=='sekaAsk'||!S.pending||S.pending.list[S.pending.i]!==seat)return{err:'Қазір сіздің кезегіңіз емес.'};answerSeka(S,!!a.join);r={ok:true}}
 else if(a.action==='next'){if(S.phase!=='roundEnd')return{err:'Әзір мүмкін емес.'};startNextRound(S);r={ok:true}}
 else r={err:'Белгісіз әрекет'};return r}catch(e){return{err:'Қате: '+e.message}}}

async function writeViews(code:string,S:any,seq:number){const rows=S.uids.map((u:string,i:number)=>({room_code:code,user_id:u,seq,view:viewFor(S,i)}));
 const {error}=await admin.from('room_views').upsert(rows,{onConflict:'room_code,user_id'});if(error)throw new Error(error.message)}
async function handle(user:any,a:any){
 const um=user.user_metadata||{};const nick=clean(a.nick||um.name||um.full_name||(user.email||'').split('@')[0]||'Қонақ')||'Қонақ';const avatar=okUrl(um.avatar_url||um.picture);
 const code=clean(a.code,5).toUpperCase();
 if(a.action==='create'){for(let t=0;t<8;t++){const c=mkCode();const {error}=await admin.from('rooms').insert({code:c,host:user.id});if(!error){await admin.from('room_players').insert({room_code:c,user_id:user.id,nick,avatar,seat:0});return{code:c}}}return{error:'Қате, қайталаңыз'}}
 const {data:room}=await admin.from('rooms').select('*').eq('code',code).maybeSingle();
 if(!room)return{error:'Бөлме табылмады'};
 const {data:pl}=await admin.from('room_players').select('*').eq('room_code',code).order('seat');
 const mine=(pl||[]).find((p:any)=>p.user_id===user.id);
 if(a.action==='join'){if(mine)return{code};if(room.status!=='lobby')return{error:'Ойын басталып кетті'};if((pl||[]).length>=4)return{error:'Бөлме толы (4 ойыншы)'};
  const seat=Math.max(-1,...(pl||[]).map((p:any)=>p.seat))+1;const {error}=await admin.from('room_players').insert({room_code:code,user_id:user.id,nick,avatar,seat});return error?{error:'Қосыла алмадыңыз'}:{code}}
 if(!mine)return{error:'Сіз бұл бөлмеде жоқсыз'};
 if(a.action==='leave'){if(room.status==='lobby'){if(room.host===user.id)await admin.from('rooms').delete().eq('code',code);else await admin.from('room_players').delete().eq('room_code',code).eq('user_id',user.id)}
  else if(room.host===user.id&&room.status==='finished')await admin.from('rooms').delete().eq('code',code);return{ok:true}}
 if(a.action==='start'){if(room.host!==user.id)return{error:'Тек бөлме иесі бастай алады'};if(room.status!=='lobby')return{error:'Ойын басталған'};if(pl!.length<2)return{error:'Кемінде 2 ойыншы керек'};
  const S:any=newGame(pl!.length,pl!.map((p:any)=>p.nick),rnd,[],0);S.uids=pl!.map((p:any)=>p.user_id);S.players.forEach((p:any,i:number)=>{p.av=pl![i].avatar||''});
  await admin.from('room_state').upsert({room_code:code,state:S,seq:1});await admin.from('rooms').update({status:'playing'}).eq('code',code);await writeViews(code,S,1);return{ok:true}}
 const {data:rs}=await admin.from('room_state').select('state,seq').eq('room_code',code).maybeSingle();
 if(!rs)return{error:'Ойын әлі басталмаған'};
 const S=rs.state;S.rnd=rnd;const seat=S.uids.indexOf(user.id);if(seat<0)return{error:'Сіз ойыншы емессіз'};
 const r:any=applyAction(S,seat,a);if(r.err)return{error:r.err};
 const seq=rs.seq+1;const {data:up}=await admin.from('room_state').update({state:S,seq,updated_at:new Date().toISOString()}).eq('room_code',code).eq('seq',rs.seq).select('seq');
 if(!up||!up.length)return{error:'Синхрондау қатесі, қайталаңыз'};
 await writeViews(code,S,seq);if(S.phase==='gameEnd')await admin.from('rooms').update({status:'finished'}).eq('code',code);return{ok:true}}
Deno.serve(async(req:Request)=>{if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 try{const token=(req.headers.get('Authorization')||'').replace('Bearer ','');const {data}=await admin.auth.getUser(token);if(!data||!data.user)return J({error:'Алдымен кіріңіз'});
  const a=await req.json();return J(await handle(data.user,a))}catch(e){return J({error:'Сервер қатесі: '+(e as Error).message})}});
