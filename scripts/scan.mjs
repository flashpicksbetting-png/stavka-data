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
   const inS=odd>=F.omin&&odd<=F.omax,inL=odd>=F.lmin&&odd<=F.lmax;const hp=bks.some(b=>b.bk==='pinnacle');if((!inS&&!inL)||edge<(hp?F.emin:3)||edge>F.emax||odd>med*1.25)return;
   let mvF=null,ageF=null,mvL=null,ageL=null,o0F=null;
   if(old){if(now-old.a[2]>20*6e4){mvF=(p-old.a[0])/old.a[0];ageF=(now-old.a[2])/36e5;o0F=old.a[1]}
    if(now-old.b[2]>20*6e4){mvL=(p-old.b[0])/old.b[0];ageL=(now-old.b[2])/36e5}}
   const tier=(p>=F.conf&&edge>=3)?3:edge>=3?2:1;
   D[k[0]==='h'?'ch':'ct']++;res.push({e:{id:ev.id,home:ev.home_team,away:ev.away_team,t:ev.commence_time,lg:ev.lgTitle},sel:s,mk:k.split('|')[0],line:k.split('|')[1],odd,leg:inL,bo:inL?Object.fromEntries(soft.map(b=>[b.title,b.o[s]])):null,bk:best.title,top:soft.map(b=>[b.title,b.o[s]]).sort((x,y)=>y[1]-x[1]).slice(0,3),pin:(bks.find(b=>b.bk==='pinnacle')||{o:{}}).o[s]||null,med,edge,p,src,tier,rank:tier*1000+edge*(0.5+p),mvF,ageF,mvL,ageL,o0F})})}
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
export async function main(){
 KEY=(process.env.PROPLINE_KEY||'').trim().replace(/^["']+|["']+$/g,'');if(!KEY){console.error('Не задан секрет PROPLINE_KEY');process.exit(1)}
 const S=rd('data.json',{}),ST=rd('state.json',{});S.picks=S.picks||{};S.parlays=S.parlays||{};ST.snap=ST.snap||{};
 const P={snap:ST.snap,ns:{}};D={tseen:0,h:0,t:0,ch:0,ct:0};
 const sports=(await j('/sports').catch(e=>{if(e.status===401)console.error('PropLine не принял ключ (401). Проверь секрет PROPLINE_KEY: без пробелов, кавычек и переносов, ключ скопирован целиком.');throw e})).filter(s=>cat(s.key)&&s.active!==false);console.log('Турниров:',sports.length);
 const t0=Date.now(),now=t0+10*6e4,W=new Set([dkey(t0),dkey(t0+864e5)]),all=[];let n=0,fails=0;
 await pool(sports,4,async s=>{let d;try{d=await j(`/sports/${s.key}/odds?markets=h2h,totals`)}catch(e){fails++;console.log(s.title+': '+e.message);return}
  (Array.isArray(d)?d:[]).filter(ev=>{const t=Date.parse(ev.commence_time);return !ev.live&&!ev.is_outright&&t>=now&&W.has(dkey(t))}).forEach(ev=>{n++;ev.lgTitle=s.title;analyse(ev,P).forEach(r=>all.push({...r,cat:cat(s.key)[0]}))})});
 if(fails&&!n){console.error('Данные не получены, файлы не изменены');process.exit(1)}
 console.log(`Тоталов в данных: ${D.tseen}. Оценено линий: победы ${D.h}, тоталы ${D.t}. Подходящих: победы ${D.ch}, тоталы ${D.ct}. Матчей: ${n}. Ошибок: ${fails}.`);
 const grp={};all.filter(r=>!r.leg).forEach(r=>{const k=dkey(r.e.t)+'|'+r.cat;(grp[k]=grp[k]||[]).push(r)});
 for(const k in grp){const[d,c]=k.split('|'),slot=S.picks[d]?.[c];if(slot&&slot.main&&Date.parse(slot.main.e.t)<Date.now())continue;
  const ch=choose(grp[k]),pv={};if(slot)[slot.main,slot.alt].forEach(x=>x&&(pv[pk(x)]={o0:x.o0,t0:x.t0}));
  [ch.main,ch.alt].forEach(x=>{if(!x)return;const p=pv[pk(x)];x.o0=p?p.o0:x.odd;x.t0=p?p.t0:Date.now()});(S.picks[d]=S.picks[d]||{})[c]={main:ch.main,alt:ch.alt,upd:Date.now()}}
 const lgp={},built={};all.filter(r=>r.leg).forEach(r=>{const k=dkey(r.e.t)+'|'+r.cat;(lgp[k]=lgp[k]||[]).push(r)});let np=0;
 for(const k in lgp){const[d,c]=k.split('|'),old=S.parlays[d]?.[c];if(old&&Math.min(...old.legs.map(l=>Date.parse(l.e.t)))<Date.now())continue;const pr=buildParlay(lgp[k]);if(pr){(S.parlays[d]=S.parlays[d]||{})[c]=pr;np++;built[k]=1}}
 console.log(`Ног для парлеев: ${all.filter(r=>r.leg).length}. Собрано парлеев: ${np}.`);
 if(!fails){[...W].forEach(d=>{[S.picks,S.parlays].forEach((M,mi)=>{const m=M[d];if(!m)return;Object.keys(m).forEach(c=>{const s=m[c];const t=mi===0?(s.main?Date.parse(s.main.e.t):0):(s.legs?Math.min(...s.legs.map(l=>Date.parse(l.e.t))):0);if(!t||t<Date.now())return;if(!(mi===0?grp[d+'|'+c]:built[d+'|'+c]))delete m[c]})})})}
 const keep={};for(const k in ST.snap)if(Date.now()-ST.snap[k].b[2]<72*36e5)keep[k]=ST.snap[k];ST.snap=Object.assign(keep,P.ns);
 const cut=dkey(Date.now()-180*864e5);[S.picks,S.parlays].forEach(M=>{for(const d in M)if(d<cut)delete M[d]});
 S.v=1;S.updated=Date.now();S.remain=remain;S.fails=fails;S.tz=TZ;
 fs.writeFileSync('data.json',JSON.stringify(S));fs.writeFileSync('state.json',JSON.stringify(ST));
 console.log('Готово. Запросов осталось сегодня:',remain);
}
import {pathToFileURL} from 'node:url';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e);process.exit(1)});
