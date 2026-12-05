import fs from 'node:fs';
const TZ=process.env.TZ_NAME||'Europe/Kyiv';
const dkey=t=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(new Date(t));


const API='https://api.prop-line.com/v1',F={lmin:1.2,lmax:1.45,omin:1.6,omax:2.5,emin:1,emax:12,conf:0.6};
const CAT=[['soccer_','⚽','Футбол'],['basketball_','🏀','Баскетбол'],['hockey_','🏒','Хоккей'],['tennis','🎾','Теннис'],['table_tennis','🏓','Настольный теннис'],['baseball_','⚾','Бейсбол'],['football_','🏈','Американский футбол'],['mma_','🥊','MMA'],['boxing','🥊','Бокс'],['rugby_','🏉','Регби'],['cricket','🏏','Крикет'],['darts','🎯','Дартс'],['snooker','🎱','Снукер'],['volleyball','🏐','Волейбол'],['badminton','🏸','Бадминтон'],['esports','🎮','Киберспорт'],['aussie_rules','🏉','AFL'],['handball','🤾','Гандбол']];
const SH={pinnacle:3,bet105:1.5,sbobet:2,betfair_ex:2,matchbook:2,smarkets:2};
const NOBET=new Set(['betfair_ex','matchbook','smarkets','novig','prophetx','sxbet','kalshi','polymarket','polymarket_us','betdaq','prizepicks','underdog','sleeper','dabble','parlayplay','pick6','courtside']);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cat=k=>CAT.find(c=>k.startsWith(c[0]));
const dec=p=>Math.abs(p)>=100?(p>0?1+p/100:1+100/-p):p;
let KEY='',remain=null,D={};async function j(path){for(let t=0;t<4;t++){let r;try{r=await fetch(API+path+(path.includes('?')?'&':'?')+'apiKey='+KEY)}catch(e){const er=new Error('net');er.net=1;throw er}
 const h=r.headers.get('x-daily-remaining');if(h!==null)remain=+h;
 if(r.status===429||r.status===503){const ra=+r.headers.get('retry-after')||1;if(ra>30)throw new Error('Дневной лимит запросов исчерпан');await new Promise(s=>setTimeout(s,ra*1000+200));continue}
 if(!r.ok){const e=new Error(r.status+' '+(await r.text()).slice(0,140));e.status=r.status;throw e}return r.json()}throw new Error('Слишком много запросов подряд')}
function devig(odds){const pi=odds.map(o=>1/o),B=pi.reduce((a,x)=>a+x,0);
 const f=z=>pi.map(x=>(Math.sqrt(z*z+4*(1-z)*x*x/B)-z)/(2*(1-z)));let lo=0,hi=0.4;
 for(let i=0;i<60;i++){const z=(lo+hi)/2;if(f(z).reduce((a,x)=>a+x,0)>1)lo=z;else hi=z}
 const p=f((lo+hi)/2),s=p.reduce((a,x)=>a+x,0);return p.map(x=>x/s)}
function lines(ev){const L={};
 for(const bk of ev.bookmakers||[])for(const m of bk.markets||[]){
  if(m.team||m.period||m.suspended_at||(m.line_type&&m.line_type!=='main'))continue;
  if(Date.now()-Date.parse(m.last_update)>90*6e4)continue;let k,o={};
  if(m.key==='h2h'){const oc=m.outcomes;if(oc.length!==2&&oc.length!==3)continue;
   oc.forEach((x,i)=>{o[x.side||(i===0?'home':i===1?'away':'draw')]=dec(x.price)});if(Object.keys(o).length!==oc.length)continue;k='h2h|'+oc.length}
  else if(m.key==='totals'){const ov=m.outcomes.find(x=>x.name==='Over'),un=m.outcomes.find(x=>x.name==='Under');
   if(!ov||!un||ov.point!==un.point||Math.abs(ov.point%1)!==0.5)continue;o={Over:dec(ov.price),Under:dec(un.price)};k='totals|'+ov.point;D.tseen++}
  else continue;(L[k]=L[k]||[]).push({bk:bk.key,title:bk.title,o})}
 return L}
function analyse(ev,P){const res=[],L=lines(ev),now=Date.now();
 for(const k in L){const bks=L[k],sels=Object.keys(bks[0].o);if(!bks.every(b=>sels.every(s=>b.o[s])))continue;
  const sharp=bks.filter(b=>SH[b.bk]),soft=bks.filter(b=>!SH[b.bk]&&!NOBET.has(b.bk));if(soft.length<2)continue;
  D[k[0]==='h'?'h':'t']++;const dv=b=>devig(sels.map(s=>b.o[s]));let fair,src;
  if(sharp.length){const w=sharp.map(b=>SH[b.bk]),W=w.reduce((a,x)=>a+x,0),d=sharp.map(dv);fair=sels.map((_,i)=>d.reduce((a,x,t)=>a+x[i]*w[t],0)/W);src=sharp.map(b=>b.title).join('+')}
  else{const pl=bks.filter(b=>!NOBET.has(b.bk));if(pl.length<5)continue;const d=pl.map(dv);fair=sels.map((_,i)=>d.reduce((a,x)=>a+x[i],0)/d.length);src='Консенсус '+pl.length+' БК'}
  sels.forEach((s,i)=>{const id=ev.id+'|'+k+'|'+s,old=P.snap[id],p=fair[i];
   const pr=soft.map(b=>b.o[s]).sort((a,b)=>a-b),med=pr[pr.length>>1],best=soft.reduce((a,b)=>b.o[s]>a.o[s]?b:a),odd=best.o[s],edge=(odd*p-1)*100;
   const cur=[+p.toFixed(4),+odd.toFixed(3),now];if(p>0.2&&p<0.85)P.ns[id]={a:old?old.a:cur,b:cur};
   {const mv=o=>o&&now-o[2]>20*6e4?[(p-o[0])/o[0],(now-o[2])/36e5]:[null,null],[mF,aF]=mv(old&&old.a),[mL,aL]=mv(old&&old.b);
    P.cur[id]={odd,bk:best.title,top:soft.map(b=>[b.title,b.o[s]]).sort((x,y)=>y[1]-x[1]).slice(0,3),pin:(bks.find(b=>b.bk==='pinnacle')||{o:{}}).o[s]||null,med,edge,p,src,hp:bks.some(b=>b.bk==='pinnacle'),mvF:mF,ageF:aF,mvL:mL,ageL:aL,bo:Object.fromEntries(soft.map(b=>[b.title,b.o[s]]))}}
   const inS=odd>=F.omin&&odd<=F.omax,inL=odd>=F.lmin&&odd<=F.lmax;const hp=bks.some(b=>b.bk==='pinnacle');if((!inS&&!inL)||edge<(hp?F.emin:3)||edge>F.emax||odd>med*1.25)return;
   let mvF=null,ageF=null,mvL=null,ageL=null,o0F=null;
   if(old){if(now-old.a[2]>20*6e4){mvF=(p-old.a[0])/old.a[0];ageF=(now-old.a[2])/36e5;o0F=old.a[1]}
    if(now-old.b[2]>20*6e4){mvL=(p-old.b[0])/old.b[0];ageL=(now-old.b[2])/36e5}}
   const tier=(p>=F.conf&&edge>=3)?3:edge>=3?2:1;
   D[k[0]==='h'?'ch':'ct']++;res.push({e:{id:ev.id,home:ev.home_team,away:ev.away_team,t:ev.commence_time,lg:ev.lgTitle,sk:ev.sport_key,tn:ev.tournament||null,tr:ev.tour||null,ti:ev.tier||null,db:ev.doubles||false,qu:ev.qualifying==null?null:ev.qualifying},sel:s,mk:k.split('|')[0],line:k.split('|')[1],odd,leg:inL,bo:inL?Object.fromEntries(soft.map(b=>[b.title,b.o[s]])):null,bk:best.title,top:soft.map(b=>[b.title,b.o[s]]).sort((x,y)=>y[1]-x[1]).slice(0,3),pin:(bks.find(b=>b.bk==='pinnacle')||{o:{}}).o[s]||null,med,edge,p,src,tier,rank:tier*1000+edge*(0.5+p),mvF,ageF,mvL,ageL,o0F})})}
 return res}
function buildParlay(legs){const byM={};legs.forEach(r=>{if(!byM[r.e.id]||byM[r.e.id].rank<r.rank)byM[r.e.id]=r});
 const pool=Object.values(byM).sort((a,b)=>b.rank-a.rank).slice(0,7),n=pool.length,cs=[];let best=null;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){cs.push([pool[i],pool[j]]);for(let k=j+1;k<n;k++)cs.push([pool[i],pool[j],pool[k]])}
 cs.forEach(c=>{Object.keys(c[0].bo).filter(b=>c.every(r=>r.bo[b])).forEach(b=>{const odd=c.reduce((a,r)=>a*r.bo[b],1),pp=c.reduce((a,r)=>a*r.p,1),ev=pp*odd-1,sc=Math.round(ev*400)/400+(c.length===3?0.02:0),key=c.map(r=>r.e.id).sort().join(',')+'|'+b;
  if(ev>0.01&&(!best||sc>best.sc||(sc===best.sc&&key<best.key)))best={c,b,odd,pp,ev,sc,key}})});
 return best&&{legs:best.c.map(r=>({e:r.e,sel:r.sel,mk:r.mk,line:r.line,cat:r.cat,p:r.p,odd:r.odd,ob:r.bo[best.b]})),book:best.b,odd:best.odd,theo:best.c.reduce((a,r)=>a*r.odd,1),p:best.pp,ev:best.ev,upd:Date.now()}}
const pk=r=>r.e.id+'|'+r.mk+'|'+r.line+'|'+r.sel;
function choose(a){a.sort((x,y)=>y.rank-x.rank);const m=a[0];return{main:m,alt:a.find(r=>r.mk!==m.mk)||a.find(r=>r.e.id!==m.e.id)||a.find(r=>pk(r)!==pk(m))||null}}

const rd=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){return d}};
async function pool(items,n,fn){let i=0;await Promise.all(Array(n).fill(0).map(async()=>{while(i<items.length)await fn(items[i++])}))}
const MODE0=(process.env.MODE||'full').trim(),MODE=MODE0==='light'?'light':MODE0==='test'?'test':'full',SIGCAP=6;
const GR=(hp,edge,src,ti)=>{if(ti==='itf'||ti==='utr'||ti==='exhibition')return'C';const sn=/^Консенсус/.test(src)?0:String(src).split('+').length;return hp&&edge>=3?'A':hp?'B':(sn>=2&&edge>=3?'B':'C')};
const NT=(process.env.NTFY_TOPIC||'').trim(),APPURL=(process.env.APP_URL||'').trim();
async function ntfy(title,message,opt={}){if(!NT)return false;
 try{const body={topic:NT,title,message,priority:opt.priority||3,tags:opt.tags||[]};if(APPURL)body.click=APPURL;
  const r=await fetch('https://ntfy.sh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok){console.log('ntfy:',r.status);return false}return true}catch(e){console.log('ntfy error:',e.message);return false}}
const hm=t=>new Intl.DateTimeFormat('ru-RU',{timeZone:TZ,hour:'2-digit',minute:'2-digit'}).format(new Date(t));
const nmk=x=>x.mk==='h2h'?(x.sel==='draw'?'Ничья (X)':'Победа: '+(x.sel==='home'?x.e.home:x.e.away)):(x.sel==='Over'?'Тотал больше ':'Тотал меньше ')+x.line;
const spName=c=>(CAT.find(k=>k[0]===c)||[0,0,c])[2];
export async function main(){
 if(MODE==='test'){const ok=await ntfy('✅ Тест уведомлений','Если ты видишь это сообщение, уведомления настроены правильно.',{tags:['white_check_mark']});console.log(ok?'Тестовое уведомление отправлено':'Не отправлено: нет секрета NTFY_TOPIC или ошибка');return}
 KEY=(process.env.PROPLINE_KEY||'').trim().replace(/^["']+|["']+$/g,'');if(!KEY){console.error('Не задан секрет PROPLINE_KEY');process.exit(1)}
 const S=rd('data.json',{}),ST=rd('state.json',{});S.picks=S.picks||{};S.parlays=S.parlays||{};S.sig=S.sig||{};ST.snap=ST.snap||{};
 const P={snap:ST.snap,ns:{},cur:{}};D={tseen:0,h:0,t:0,ch:0,ct:0};
 const t0=Date.now(),nowT=t0,now=t0+10*6e4,W=new Set([dkey(t0),dkey(t0+864e5)]),fresh=new Set(),LK=new Set(),LC=new Set();
 let sports;
 if(MODE==='light'){
  const near=e=>{const t=Date.parse(e.t);return t>nowT&&t-nowT<=150*6e4},mark=(e,c)=>{if(near(e)){if(e.sk)LK.add(e.sk);else LC.add(c)}};
  for(const d in S.picks)for(const c in S.picks[d]){const m=S.picks[d][c];[m.main,m.alt].forEach(x=>x&&mark(x.e,c))}
  for(const d in S.sig)for(const c in S.sig[d])S.sig[d][c].forEach(x=>mark(x.e,c));
  for(const d in S.parlays)for(const c in S.parlays[d]){const pr=S.parlays[d][c];if(pr.legs&&Math.min(...pr.legs.map(l=>Date.parse(l.e.t)))>nowT)pr.legs.forEach(l=>mark(l.e,c))}
  if(!LK.size&&!LC.size){console.log('Light: нет ставок, до матча которых меньше 2.5 часа');return}
  sports=[...LK].map(k=>({key:k,title:k}));
  if(LC.size)(await j('/sports')).filter(x=>cat(x.key)&&x.active!==false&&LC.has(cat(x.key)[0])&&!LK.has(x.key)).forEach(x=>sports.push(x));
 }else sports=(await j('/sports').catch(e=>{if(e.status===401)console.error('PropLine не принял ключ (401). Проверь секрет PROPLINE_KEY.');throw e})).filter(x=>cat(x.key)&&x.active!==false);
 console.log('Режим:',MODE,'· турниров:',sports.length);
 const TM={},ALIAS={};
 if(MODE==='full'&&sports.some(x=>x.key==='tennis')){try{(await j('/sports/tennis/events')).forEach(x=>{TM[x.id]=x;(x.merged_from_event_ids||[]).forEach(o=>{TM[o]=x})})}catch(e){console.log('tennis events:',e.message)}}
 const all=[];let n=0,fails=0;
 await pool(sports,4,async s=>{let d;try{d=await j(`/sports/${s.key}/odds?markets=h2h,totals`)}catch(e){fails++;console.log(s.title+': '+e.message);return}
  (Array.isArray(d)?d:[]).forEach(ev=>(ev.merged_from_event_ids||[]).forEach(o=>{ALIAS[String(o)]=ev.id}));
  (Array.isArray(d)?d:[]).filter(ev=>{const t=Date.parse(ev.commence_time);return !ev.live&&!ev.is_outright&&t>=now&&W.has(dkey(t))}).forEach(ev=>{n++;ev.lgTitle=s.title;ev.sport_key=s.key;{const tm=TM[ev.id];if(tm){ev.tier=tm.tier;ev.doubles=tm.doubles;ev.qualifying=tm.qualifying}}analyse(ev,P).forEach(r=>all.push({...r,cat:cat(s.key)[0]}))})});
 if(fails&&!n){console.error('Данные не получены, файлы не изменены');process.exit(1)}
 console.log(`Тоталов в данных: ${D.tseen}. Оценено линий: победы ${D.h}, тоталы ${D.t}. Подходящих: победы ${D.ch}, тоталы ${D.ct}. Матчей: ${n}. Ошибок: ${fails}.`);
 const first=x=>{x.f={odd:x.odd,edge:x.edge,p:x.p,t:nowT};x.o0=x.odd;x.t0=nowT;x.st='ok';x.chk=nowT;x.n=1;x.grade=GR(x.pin!=null,x.edge,x.src,x.e.ti);x.h=[[nowT,'ok',+x.odd.toFixed(3),+x.edge.toFixed(2)]];fresh.add(x);return x};
 let nSig=0,np=0;
 if(MODE==='full'){
  const grp={};all.filter(r=>!r.leg).forEach(r=>{const k=dkey(r.e.t)+'|'+r.cat;(grp[k]=grp[k]||[]).push(r)});
  for(const k in grp){const[d,c]=k.split('|'),slot=S.picks[d]?.[c];
   if(!slot||!slot.main){const ch=choose(grp[k]);first(ch.main);if(ch.alt)first(ch.alt);(S.picks[d]=S.picks[d]||{})[c]={main:ch.main,alt:ch.alt,upd:nowT};continue}
   if(Date.parse(slot.main.e.t)<nowT||slot.alt)continue;
   const rest=grp[k].filter(r=>pk(r)!==pk(slot.main)).sort((a,b)=>b.rank-a.rank),a=rest.find(r=>r.mk!==slot.main.mk)||rest.find(r=>r.e.id!==slot.main.e.id)||rest[0];
   if(a){slot.alt=first(a);slot.upd=nowT}}
  for(const k in grp){const[d,c]=k.split('|'),slot=S.picks[d]?.[c],list=((S.sig[d]=S.sig[d]||{})[c]=S.sig[d][c]||[]);
   const used=new Set([slot&&slot.main&&slot.main.e.id,slot&&slot.alt&&slot.alt.e.id,...list.map(x=>x.e.id)]),byE={};
   grp[k].filter(r=>!used.has(r.e.id)).sort((a,b)=>b.rank-a.rank).forEach(r=>{if(!byE[r.e.id])byE[r.e.id]=r});
   Object.values(byE).sort((a,b)=>b.rank-a.rank).forEach(r=>{if(list.length<SIGCAP){list.push(first(r));nSig++}})}
  const lgp={};all.filter(r=>r.leg).forEach(r=>{const k=dkey(r.e.t)+'|'+r.cat;(lgp[k]=lgp[k]||[]).push(r)});
  for(const k in lgp){const[d,c]=k.split('|');if(S.parlays[d]?.[c])continue;const pr=buildParlay(lgp[k]);if(pr){pr.f={odd:pr.odd,ev:pr.ev,p:pr.p,t:nowT};pr.st='ok';pr.chk=nowT;pr.n=1;pr.h=[[nowT,'ok',+pr.odd.toFixed(3),+(pr.ev*100).toFixed(2)]];fresh.add(pr);(S.parlays[d]=S.parlays[d]||{})[c]=pr;np++}}
 }
 // обновление уже найденных ставок/сигналов/парлеев (сами записи не заменяются и не удаляются)
 const stOf=cc=>cc.edge>=(cc.hp?F.emin:3)?'ok':cc.edge>0?'weak':'lost';
 const touch=(x,st,odd,edge)=>{if(x.st!==st){(x.h=x.h||[]).push([nowT,st,+(+odd).toFixed(3),+(+edge).toFixed(2)]);if(x.h.length>16)x.h.splice(1,x.h.length-16);x.st=st}};
 const inScope=(e,c)=>MODE==='full'||(Date.parse(e.t)-nowT<=150*6e4&&(e.sk?LK.has(e.sk):LC.has(c)));
 let nu=0;
 const refresh=(x,c)=>{if(fresh.has(x))return;if(Date.parse(x.e.t)<=nowT){touch(x,'started',x.odd,x.edge);return}
  if(!inScope(x.e,c))return;let cc=P.cur[pk(x)];if(!cc&&ALIAS[x.e.id]){const nid=ALIAS[x.e.id],c2=P.cur[nid+'|'+x.mk+'|'+x.line+'|'+x.sel];if(c2){cc=c2;x.e.id=nid}}if(!cc){if(!fails){touch(x,'noline',x.odd,x.edge);x.n=0}return}
  Object.assign(x,{odd:cc.odd,bk:cc.bk,top:cc.top,pin:cc.pin,med:cc.med,edge:cc.edge,p:cc.p,src:cc.src,mvF:cc.mvF,ageF:cc.ageF,mvL:cc.mvL,ageL:cc.ageL});
  x.tier=(cc.p>=F.conf&&cc.edge>=3)?3:cc.edge>=3?2:1;x.grade=GR(cc.hp,cc.edge,cc.src,x.e.ti);const st=stOf(cc);touch(x,st,x.odd,x.edge);x.n=st==='ok'?(x.n||0)+1:0;x.chk=nowT;
  if(Date.parse(x.e.t)-nowT<=150*6e4)x.pre={t:nowT,odd:cc.odd,edge:cc.edge,pin:cc.pin,p:cc.p};nu++};
 const refreshPar=(pr,c)=>{if(fresh.has(pr)||!pr.legs)return;if(Math.min(...pr.legs.map(l=>Date.parse(l.e.t)))<=nowT){touch(pr,'started',pr.odd,pr.ev*100);return}
  if(!pr.legs.every(l=>inScope(l.e,c)))return;pr.legs.forEach(l=>{const nid=ALIAS[l.e.id];if(nid&&!P.cur[l.e.id+'|'+l.mk+'|'+l.line+'|'+l.sel])l.e.id=nid});
  const cs=pr.legs.map(l=>P.cur[l.e.id+'|'+l.mk+'|'+l.line+'|'+l.sel]);
  if(cs.some(x=>!x||x.bo[pr.book]==null)){if(!fails){touch(pr,'noline',pr.odd,pr.ev*100);pr.n=0}return}
  pr.legs.forEach((l,i)=>{l.ob=cs[i].bo[pr.book];l.odd=cs[i].odd;l.p=cs[i].p});
  pr.odd=pr.legs.reduce((a,l)=>a*l.ob,1);pr.theo=pr.legs.reduce((a,l)=>a*l.odd,1);pr.p=pr.legs.reduce((a,l)=>a*l.p,1);pr.ev=pr.p*pr.odd-1;
  const st=pr.ev>0.01?'ok':pr.ev>0?'weak':'lost';touch(pr,st,pr.odd,pr.ev*100);pr.n=st==='ok'?(pr.n||0)+1:0;pr.chk=nowT;nu++};
 for(const d in S.picks)for(const c in S.picks[d]){refresh(S.picks[d][c].main,c);if(S.picks[d][c].alt)refresh(S.picks[d][c].alt,c)}
 for(const d in S.sig)for(const c in S.sig[d])S.sig[d][c].forEach(x=>refresh(x,c));
 for(const d in S.parlays)for(const c in S.parlays[d])refreshPar(S.parlays[d][c],c);
 // ---- уведомления (ntfy): напоминание перед матчем и отмена ----
 let nSent=0;
 const live=x=>nowT-(x.chk||0)<=45*6e4;
 const sendPre=async(x,c,mins)=>{const mv=x.mvF!=null?` · линия ${x.mvF>=0?'↗':'↘'} ${(x.mvF*100).toFixed(1)}%`:'';
  const ok=await ntfy(`⚡ Через ~${Math.round(mins/5)*5} мин · ${spName(c)}`,`${x.e.tn||x.e.lg} · ${hm(x.e.t)}\n${x.e.home} — ${x.e.away}\n${nmk(x)} @ ${x.odd.toFixed(2)} (${x.bk})\n${x.grade} · edge ${x.edge>=0?'+':''}${x.edge.toFixed(1)}% · подтверждён ×${x.n}${mv}`,{tags:['zap']});
  if(ok){x.nt={t:nowT,odd:x.odd,edge:x.edge};nSent++}};
 const sendCancel=async(x,c)=>{const ok=await ntfy(`⚠️ Валуй пропал · ${spName(c)}`,`${x.e.home} — ${x.e.away}\n${nmk(x)}: сейчас @ ${x.odd.toFixed(2)}, edge ${x.edge>=0?'+':''}${x.edge.toFixed(1)}%. Лучше не брать.`,{priority:4,tags:['warning']});if(ok){x.nc=nowT;nSent++}};
 if(NT){
  const items=[];for(const d in S.picks)for(const c in S.picks[d]){const m=S.picks[d][c];if(m.main)items.push([m.main,c,true]);if(m.alt)items.push([m.alt,c,true])}
  for(const d in S.sig)for(const c in S.sig[d])S.sig[d][c].forEach(x=>items.push([x,c,false]));
  for(const [x,c,pick] of items){const mins=(Date.parse(x.e.t)-nowT)/6e4;if(mins<=0||!live(x))continue;
   if(!x.nt&&(x.grade==='A'||(x.grade==='B'&&pick))&&x.st==='ok'&&(x.n||0)>=2&&mins>=20&&mins<=80)await sendPre(x,c,mins);
   else if(x.nt&&!x.nc&&(x.st==='weak'||x.st==='lost'))await sendCancel(x,c)}
  for(const d in S.parlays)for(const c in S.parlays[d]){const pr=S.parlays[d][c];if(!pr.legs||!live(pr))continue;const mins=(Math.min(...pr.legs.map(l=>Date.parse(l.e.t)))-nowT)/6e4;if(mins<=0)continue;
   if(!pr.nt&&pr.st==='ok'&&(pr.n||0)>=2&&mins>=20&&mins<=80){const ok=await ntfy(`⚡ Парлей через ~${Math.round(mins/5)*5} мин · ${spName(c)}`,`Общий кэф ${pr.odd.toFixed(2)} (${pr.book}) · ${pr.legs.length} ноги, подтверждён ×${pr.n}\n`+pr.legs.map(l=>`${l.e.home} — ${l.e.away}: ${nmk(l)} @ ${l.ob.toFixed(2)}`).join('\n'),{tags:['zap']});if(ok){pr.nt={t:nowT,odd:pr.odd};nSent++}}
   else if(pr.nt&&!pr.nc&&(pr.st==='weak'||pr.st==='lost')){const ok=await ntfy(`⚠️ Парлей: валуй пропал · ${spName(c)}`,`Сейчас @ ${pr.odd.toFixed(2)}, преимущество ${(pr.ev*100).toFixed(1)}%. Лучше не брать.`,{priority:4,tags:['warning']});if(ok){pr.nc=nowT;nSent++}}}
  console.log('Уведомлений отправлено:',nSent)}
 else console.log('Уведомления выключены (нет секрета NTFY_TOPIC)');
 console.log(`Новых сигналов: ${nSig}. Новых парлеев: ${np}. Обновлено записей: ${nu}.`);
 const keep={};for(const k in ST.snap)if(Date.now()-ST.snap[k].b[2]<72*36e5)keep[k]=ST.snap[k];ST.snap=Object.assign(keep,P.ns);
 const cut=dkey(Date.now()-180*864e5);[S.picks,S.parlays,S.sig].forEach(M=>{for(const d in M)if(d<cut)delete M[d]});
 S.v=2;S.updated=Date.now();S.remain=remain;S.fails=fails;S.tz=TZ;S.mode=MODE;
 fs.writeFileSync('data.json',JSON.stringify(S));fs.writeFileSync('state.json',JSON.stringify(ST));
 console.log('Готово. Запросов осталось сегодня:',remain);
}
import {pathToFileURL} from 'node:url';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e);process.exit(1)});
