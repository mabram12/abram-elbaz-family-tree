// The whole-family chart. People and families come from P and F in data.js.
const UNSURE=new Set(['sarar','yehouda','yaakove','hasdai']); // people whose link to the family isn't certain
const famOf=i=>F.find(f=>f[2].includes(i)),own=i=>F.filter(f=>f[0]===i||f[1]===i);
const parentsOf=i=>(famOf(i)||[]).slice(0,2).filter(Boolean);
const mates=i=>[...new Set(own(i).map(f=>f[0]===i?f[1]:f[0]).filter(Boolean))],kidsOf=i=>[...new Set(own(i).flatMap(f=>f[2]))];
const short=i=>P[i][0].replace(/ \(.*?\)|,.*/g,'');
const first=i=>(P[i][0].match(/“(.*?)”/)||[])[1]||(/^\S+’s /.test(P[i][0])?short(i):P[i][0].split(' ')[0]);

// What person i is to person me, for example "Mikey’s great-aunt"
function kinship(me,i){
 if(me===i)return '';
 const up=i=>{const m=new Map([[i,0]]);for(const q=[i];q.length;){const j=q.shift();parentsOf(j).forEach(k=>{if(!m.has(k)){m.set(k,m.get(j)+1);q.push(k)}})}return m};
 const great=n=>n<1?'':n===1?'great-':n+'× great-';
 const blood=(a,b)=>{const A=up(a),B=up(b);let r=null;A.forEach((u,k)=>{if(B.has(k)&&(!r||u+B.get(k)<r[0]+r[1]))r=[u,B.get(k)]});if(!r)return '';
  const [u,d]=r,s=P[b][1],w=(m,f,n)=>s==='M'?m:s==='F'?f:n;
  if(!d)return u===1?w('father','mother','parent'):great(u-2)+w('grandfather','grandmother','grandparent');
  if(!u)return d===1?w('son','daughter','child'):great(d-2)+w('grandson','granddaughter','grandchild');
  if(u===1&&d===1)return w('brother','sister','brother or sister');
  if(d===1)return great(u-2)+w('uncle','aunt','aunt or uncle');
  if(u===1)return great(d-2)+w('nephew','niece','niece or nephew');
  const gap=Math.abs(u-d);return ['first','second','third','fourth','fifth','sixth'][Math.min(u,d)-2]+' cousin'+['',' once removed',' twice removed',' three times removed',' four times removed'][gap]};
 const say=t=>(UNSURE.has(i)?'Probably ':'')+t,wed=i=>P[i][1]==='M'?'husband':P[i][1]==='F'?'wife':'spouse',spouse=wed(i);
 let t=blood(me,i);if(t)return say(`${first(me)}’s ${t}`);
 if(mates(i).includes(me))return say(`${first(me)}’s ${spouse}`);
 for(const j of mates(i))if(t=blood(me,j)){const a=`${spouse} of ${short(j)}, ${first(me)}’s ${t}`;return UNSURE.has(i)?say(a):a[0].toUpperCase()+a.slice(1)}
 for(const j of mates(me))if(t=blood(j,i))return say(`${t[0].toUpperCase()+t.slice(1)} of ${first(me)}’s ${wed(j)}, ${first(j)}`);
 return `Related to ${first(me)} by marriage`;
}

// Draws everyone in one chart: a row per generation, brothers and sisters side by side, couples joined, lines down to
// their children. onfold is called after a branch opens or closes.
function familyChart(host,{line,mum,face,gap=78,pad=200,onfold=()=>{}}){ // pad leaves room on the left for the row names
// Left-to-right order of the blocks. a+b is a couple side by side, ~a is a's brothers and sisters with their
// descendants, *a is a's children. Anyone left out is added at the end of their row.
const ORDER='chaim+sarav ~isaac isaac+malkov ~panina panina+yacob malkoj+josephs+panir ~yacob ~yaffa avromi+avromiw ~israel israel+saras ~misha misha+yaffa ~michael michael+judy sidney+aimee millie ~tony tony+patou *tony ~dan dan+mimi eli+esthere abrahame+clara abrahama+miriama chaimelm+freha josephel+chemha salomonm+mazalm yehouda abrahamc+donnac yaakove hasdai ~patou ~mimi';
const ROWS=['Mikey’s generation','Parents','Grandparents','Great-grandparents','2× great-grandparents','3× great-grandparents','4× great-grandparents','5× great-grandparents'];
const W=126,JOIN=24,GAP=20;

const gen={mikey:0};
for(const q=['mikey'];q.length;){const i=q.shift(),f=famOf(i),go=(j,g)=>{if(j&&!(j in gen)){gen[j]=g;q.push(j)}};
 if(f){go(f[0],gen[i]+1);go(f[1],gen[i]+1);f[2].forEach(k=>go(k,gen[i]))}
 mates(i).forEach(m=>go(m,gen[i]));kidsOf(i).forEach(k=>go(k,gen[i]-1))}

// units: one person, or a couple side by side
const every=ROWS.map(()=>[]),at={};
const put=(ids,blood)=>{const u={ids,x:0,w:ids.length*W+(ids.length-1)*JOIN,g:gen[ids[0]],blood,fam:famOf(blood[0]),direct:blood.some(i=>line.has(i))};
 every[u.g].push(u);ids.forEach((i,n)=>at[i]={u,off:n*(W+JOIN)+W/2,n})};
const block=list=>list.forEach(i=>{put([i,...mates(i)],[i]);block(kidsOf(i))});
ORDER.split(' ').forEach(t=>{const i=t.slice(1);
 if(t[0]==='~')block(famOf(i)[2].filter(k=>k!==i&&!at[k]));else if(t[0]==='*')kidsOf(i).forEach(k=>put([k],[k]));
 else put(t.split('+'),t.split('+').filter(i=>line.has(i)))});
Object.keys(P).forEach(i=>{if(!at[i]&&i in gen)put([i,...mates(i).filter(m=>!at[m])],[i])});
const all=every.flat();

// where a family's line leaves its parents: between a couple, else under the one parent
const fams=F.filter(f=>f[2].length).map(f=>{const a=at[f[0]||f[1]],b=f[0]&&f[1]?at[f[1]]:null,lead=f[2].find(k=>line.has(k));
 return {f,u:a.u,off:b?(a.off+b.off)/2:a.off,pair:!!b,kids:f[2],lead,extra:f[2].filter(k=>k!==lead)}});
const below=k=>at[k].u.ids.length+fams.filter(g=>g.u===at[k].u).reduce((n,g)=>n+g.kids.reduce((m,j)=>m+below(j),0),0);
fams.forEach(f=>f.count=f.extra.reduce((n,k)=>n+below(k),0));
const folded=new Set(),famAt=f=>fams.find(g=>g.f===f);
const away=u=>!u.direct&&u.fam&&(folded.has(famAt(u.fam))||away(famAt(u.fam).u));

const card=(i,u)=>`<button class="p${line.has(i)?' l':''}${mum.has(i)?' m':''}${u.blood.includes(i)?'':' sp'}${UNSURE.has(i)?' un':''}" data-p="${i}">${line.has(i)?face(i):''}<span>${short(i)}${P[i][2]?`<small>${P[i][2]}</small>`:''}</span></button>`;
host.innerHTML=`<div class="sz"><div class="gls">${ROWS.map(r=>`<b>${r}</b>`).join('')}</div><div class="ch"><svg aria-hidden="true"></svg>${[...every].reverse().flat().map(u=>`<div class="u" data-u="${all.indexOf(u)}">${u.ids.map(i=>card(i,u)).join('')}</div>`).join('')}${fams.map((f,n)=>f.count?`<button class="f${mum.has(f.kids[0])?' m':''}" data-f="${n}"></button>`:'').join('')}</div></div>`;
const sz=host.firstChild,ch=sz.lastChild,svg=ch.firstChild,labels=[...sz.firstChild.children];
all.forEach((u,n)=>{u.el=ch.querySelector(`[data-u="${n}"]`);u.el.style.width=u.w+'px'});
fams.forEach((f,n)=>f.btn=ch.querySelector(`[data-f="${n}"]`));
const px=i=>at[i].u.x+at[i].off,ax=f=>f.u.x+f.off;

// Each unit wants to sit under its parents and over its children. Solve row by row, keeping the order and the gaps.
// Side branches pull hardest, so they stay under their own parents and the rows above make room.
let rows,shown,size,s=1,picked=null;
const place=()=>{
 all.forEach(u=>u.off=u.el.hidden=away(u));rows=every.map(r=>r.filter(u=>!u.off));
 shown=fams.filter(f=>!f.u.off).map(f=>({...f,src:f,kids:f.kids.filter(k=>!at[k].u.off)}));
 rows.forEach(r=>{let c=0;r.forEach((u,n)=>{if(n)c+=r[n-1].w+GAP;u.cum=c;u.x=c})});
 const pulls=new Map(rows.flat().map(u=>[u,[]]));
 shown.forEach(f=>f.kids.forEach(k=>{const w=!f.lead?25:k===f.lead&&gen[k]?6:1;
  pulls.get(at[k].u).push({f,o:-at[k].off,w});pulls.get(f.u).push({k,o:-f.off,w})}));
 for(let n=0,move=9;n<20000&&move>.0002;n++){move=0;
  for(const r of rows){const st=[];
   for(const u of r){let t=0,w=0;for(const p of pulls.get(u)){t+=((p.f?ax(p.f):px(p.k))+p.o)*p.w;w+=p.w}if(!w){t=u.x*.01;w=.01}
    let b={z:t/w-u.cum,w,us:[u]};while(st.length&&st.at(-1).z>=b.z){const a=st.pop();b={z:(a.z*a.w+b.z*b.w)/(a.w+b.w),w:a.w+b.w,us:a.us.concat(b.us)}}st.push(b)}
   for(const b of st)for(const u of b.us){const x=b.z+u.cum;move=Math.max(move,Math.abs(x-u.x));u.x=x}}}
 const lo=Math.min(...rows.flat().map(u=>u.x));rows.flat().forEach(u=>u.x+=pad-lo)};

const draw=()=>{const top=[],h=rows.map(r=>Math.max(...r.map(u=>u.h=u.el.offsetHeight)));let y=40;
 for(let g=rows.length-1;g>=0;g--){top[g]=y;y+=h[g]+gap}
 const units=rows.flat();units.forEach(u=>{u.y=top[u.g];u.el.style.transform=`translate(${u.x}px,${u.y}px)`});
 size=[Math.max(...units.map(u=>u.x+u.w))+40,y-gap+34];
 const seg=(d,c='')=>`<path d="${d}"${c&&` class="${c}"`}/>`;let out='';
 units.filter(u=>u.ids.length>1).forEach(u=>{u.join=u.y+Math.min(...[...u.el.children].map(c=>c.offsetHeight))/2;
  u.ids.slice(1).forEach((_,n)=>{const x=u.x+W+n*(W+JOIN);out+=seg(`M${x} ${u.join-2.5}h${JOIN}M${x} ${u.join+2.5}h${JOIN}`,'j'+(u.direct?' l':'')+(mum.has(u.ids[0])?' m':''))})});
 fams.forEach(f=>{f.geo=null;if(f.btn)f.btn.hidden=f.u.off});
 rows.forEach((r,g)=>{const used=[];
  shown.filter(f=>f.u.g===g+1).map(f=>{let a=ax(f),xs=f.kids.map(px);
   if(xs.length===1&&Math.abs(a-xs[0])<50){if(f.pair)xs=[a];else a=xs[0]} // near enough to draw straight down
   return {f,a,xs,l:Math.min(a,...xs),r:Math.max(a,...xs)}})
  .sort((p,q)=>q.r-q.l-p.r+p.l).forEach(b=>{const {f,a,xs}=b,y0=f.pair?f.u.join+2.5:f.u.y+f.u.el.children[at[f.f[0]||f.f[1]].n].offsetHeight,e=top[g];
   if(f.btn){f.btn.style.transform=`translate(${a-14}px,${f.u.y+f.u.h+6}px)`;const shut=folded.has(f.src);f.btn.textContent=shut?'+'+f.count:'−';f.btn.setAttribute('aria-expanded',!shut);
    f.btn.setAttribute('aria-label',`${shut?'Show':'Hide'} ${f.count} ${f.lead?'brothers, sisters and their families':'descendants'}`);f.btn.title=f.btn.getAttribute('aria-label')}
   if(!xs.length)return void(out+=seg(`M${a} ${y0}V${f.u.y+f.u.h+8}`));
   let n=0;while((used[n]||=[]).some(o=>o.l<b.r+12&&b.l<o.r+12))n++;used[n].push(b);
   const yy=e-gap*(n?.22:.42),down=xs.map(x=>`M${x} ${yy}V${e}`).join(''),un=f.kids.some(k=>UNSURE.has(k))||f.u.ids.some(i=>UNSURE.has(i)&&f.f.includes(i))?'q':'';
   const to=k=>xs.length>1?px(k):xs[0];f.src.geo=k=>`M${a} ${y0}V${yy}H${to(k)}V${e}`;
   out+=seg(`M${a} ${e-gap}V${yy}M${b.l} ${yy}H${b.r}${down}`,'halo')+seg(`M${a} ${y0}V${yy}M${b.l} ${yy}H${b.r}${down}`,un);
   if(f.lead)out+=seg(f.src.geo(f.lead),`d${mum.has(f.lead)?' m':''} ${un}`)})});
 svg.setAttribute('width',size[0]);svg.setAttribute('height',size[1]);svg.innerHTML=out+'<g class="hi"></g>';ch.style.width=size[0]+'px';ch.style.height=size[1]+'px';
 labels.forEach((l,g)=>l.y=top[g]);if(picked)light();scale(s)};

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let room=0; // extra space below the chart, so the last rows can rise above the card on a phone
const fitScale=()=>Math.min(1,(host.clientWidth-2)/size[0],(host.clientHeight-2)/size[1]);
const scale=(n,cx=host.clientWidth/2,cy=host.clientHeight/2)=>{n=Math.min(2,Math.max(fitScale(),n));
 const x=(host.scrollLeft+cx)/s,y=(host.scrollTop+cy)/s;s=n;ch.style.transform=`scale(${s})`;sz.style.width=size[0]*s+'px';sz.style.height=size[1]*s+room+'px';
 labels.forEach(l=>{l.style.top=l.y*s+'px';l.style.fontSize=Math.min(14,pad*s/6.5)+'px';l.hidden=s<.3});sz.style.marginTop=Math.max(0,(host.clientHeight-size[1]*s)/2)+'px';host.scrollLeft=x*s-cx;host.scrollTop=y*s-cy};
// glide so that chart point (x,y) sits at (cx,cy) in the box, at scale n
let run=0;
const fly=(x,y,n,cx=host.clientWidth/2,cy=host.clientHeight/2)=>{const id=++run;n=Math.min(2,Math.max(fitScale(),n));const s0=s,x0=(host.scrollLeft+cx)/s,y0=(host.scrollTop+cy)/s,t0=performance.now();
 const step=t=>{if(id!==run)return;const k=calm?1:Math.min(1,Math.max(0,(t-t0)/450)),e=k<.5?2*k*k:1-2*(1-k)**2;scale(s0*(n/s0)**e,cx,cy);
  host.scrollLeft=(x0+(x-x0)*e)*s-cx;host.scrollTop=(y0+(y-y0)*e)*s-cy;if(k<1)requestAnimationFrame(step)};step(calm?t0+1e3:t0)};
['pointerdown','wheel','touchstart'].forEach(e=>host.addEventListener(e,()=>run++,{passive:true}));

// shortest way from person a to person b through parents, children and partners
const way=(a,b)=>{const from={[a]:a};for(const q=[a];q.length&&!from[b];){const i=q.shift();[...parentsOf(i),...kidsOf(i),...mates(i)].forEach(j=>{if(!from[j]){from[j]=i;q.push(j)}})}
 const p=[b];while(p[0]!==a)p.unshift(from[p[0]]);return p};
const light=()=>{const {i,path}=picked,on=new Set([...path,...parentsOf(i),...mates(i),...kidsOf(i)]);let d='';
 host.classList.add('pick');ch.querySelectorAll('.p').forEach(b=>{const k=b.dataset.p;b.classList.toggle('on',on.has(k));b.classList.toggle('way',path.includes(k));b.classList.toggle('hit',k===i)});
 path.slice(1).forEach((b,n)=>{const a=path[n],f=fams.find(f=>f.geo&&(f.f.slice(0,2).includes(a)&&f.kids.includes(b)||f.f.slice(0,2).includes(b)&&f.kids.includes(a)));
  if(f)d+=f.geo(f.kids.includes(b)?b:a);else if(at[a].u===at[b].u)d+=`M${px(a)} ${at[a].u.join}H${px(b)}`});
 svg.lastChild.innerHTML=`<path d="${d}"/>`};
const reveal=i=>{let u=at[i].u,moved=false;while(u&&!u.direct){const f=famAt(u.fam);moved=folded.delete(f)||moved;u=f.u}return moved};
const relay=(u)=>{const x=u&&u.x*s-host.scrollLeft,y=u&&u.y*s-host.scrollTop;run++;ch.classList.add('mv');place();draw();
 if(!calm)svg.animate([{opacity:0},{opacity:0,offset:.6},{opacity:1}],480);if(u){host.scrollLeft=u.x*s-x;host.scrollTop=u.y*s-y}setTimeout(()=>ch.classList.remove('mv'),420)};
ch.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const f=fams[b.dataset.f];folded.has(f)?folded.delete(f):folded.add(f);relay(f.u);onfold()});
place();draw();
return {draw,scale,fly,get s(){return s},get size(){return size},get folded(){return folded.size>0},
 has:i=>!at[i].u.off,
 fit:()=>fly(size[0]/2,size[1]/2,0),
 foldAll(shut){folded.clear();if(shut)fams.forEach(f=>{if(f.count)folded.add(f)});relay();onfold()},
 // light up person i, their close family and the way to person me, then bring them into the free part of the box
 pick(i,me,{w,h,min,max}){if([reveal(i),reveal(me)].some(Boolean)){relay();onfold()}picked={i,path:way(me,i)};light();room=Math.max(0,host.clientHeight-h);scale(s);
  const xs=picked.path.map(px),ys=picked.path.map(k=>at[k].u.y),l=Math.min(...xs)-W/2-24,r=Math.max(...xs)+W/2+24,t=Math.min(...ys)-24,b=Math.max(...ys)+120,n=Math.min(max,w/(r-l),h/(b-t));
  if(n>=min)fly((l+r)/2,(t+b)/2,n,w/2,h/2);else fly(px(i),at[i].u.y+40,Math.max(min,Math.min(max,s)),w/2,h/2)},
 clear(){picked=null;room=0;sz.style.height=size[1]*s+'px';host.classList.remove('pick');svg.lastChild.innerHTML='';ch.querySelectorAll('.on,.way,.hit').forEach(b=>b.classList.remove('on','way','hit'))},
 // puts person i in the middle, with the top of person j's row at a fraction fy of the height
 centre(i,j,fy,n){fly((px(i)+px(j))/2,at[j].u.y,n,host.clientWidth/2,host.clientHeight*fy)}};
}
