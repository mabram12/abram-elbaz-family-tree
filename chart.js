// Draws everyone in one chart: a row per generation, couples joined, lines down to their children.
// People and families come from P and F in data.js.
function familyChart(host,{line,mum,face,gap=66,pad=200}){ // pad leaves room on the left for the row names
// Left-to-right order of the blocks. a+b is a couple side by side, ~a is a's brothers and sisters with their
// descendants, *a is a's children. Anyone left out is added at the end of their row.
const ORDER='chaim+sarav ~isaac isaac+malkov ~panina panina+yacob josephs+malkoj/panir ~yacob ~yaffa avromi+avromiw ~israel israel+saras ~misha misha+yaffa ~michael michael+judy sidney+aimee millie ~tony tony+patou *tony dan+mimi eli+esthere chaimelm+freha mazalm ~patou ~mimi';
const UNSURE=new Set(['sarar','mazalm']); // links drawn dashed
const ROWS=['Mikey’s generation','Parents','Grandparents','Great-grandparents','2× great-grandparents','3× great-grandparents','4× great-grandparents'];
const W=126,JOIN=24;
const famOf=i=>F.find(f=>f[2].includes(i)),own=i=>F.filter(f=>f[0]===i||f[1]===i);
const mates=i=>[...new Set(own(i).map(f=>f[0]===i?f[1]:f[0]).filter(Boolean))],kids=i=>[...new Set(own(i).flatMap(f=>f[2]))];

const gen={mikey:0};
for(const q=['mikey'];q.length;){const i=q.shift(),f=famOf(i),go=(j,g)=>{if(j&&!(j in gen)){gen[j]=g;q.push(j)}};
 if(f){go(f[0],gen[i]+1);go(f[1],gen[i]+1);f[2].forEach(k=>go(k,gen[i]))}
 mates(i).forEach(m=>go(m,gen[i]));kids(i).forEach(k=>go(k,gen[i]-1))}

// units: one box or one couple. cols holds stacks of people, side by side
const rows=ROWS.map(()=>[]),at={};
const put=(cols,blood)=>{const u={cols,x:0,w:cols.length*W+(cols.length-1)*JOIN,g:gen[cols[0][0]],blood,fam:famOf(cols[0][0])};
 rows[u.g].push(u);cols.forEach((c,n)=>c.forEach(i=>at[i]={u,off:n*(W+JOIN)+W/2,n}))};
// brothers and sisters with no partner or children share one stack. Boxes with nobody below them are used as
// spacers beside the widest families, which keeps the lines straight
const block=list=>{const has=i=>kids(i).length,leaf=list.filter(i=>!own(i).length);
 const spare=[...(leaf.length?[leaf]:[]),...list.filter(i=>own(i).length&&!has(i)).map(i=>[i])],full=list.filter(has);
 const wide=i=>{const k=kids(i);return k.filter(j=>own(j).length).length+k.some(j=>!own(j).length)>1};
 const lone=()=>{const u=spare.shift();if(u)put([u.length>1||!own(u[0]).length?u:[u[0],...mates(u[0])]],u)};
 full.forEach((i,n)=>{if(n&&wide(i))lone();put([[i,...mates(i)]],[i]);block(kids(i));if(wide(i)&&n<full.length-1)lone()});while(spare.length)lone()};
ORDER.split(' ').forEach(t=>{const i=t.slice(1);
 if(t[0]==='~')block(famOf(i)[2].filter(k=>k!==i&&!at[k]));else if(t[0]==='*')kids(i).forEach(k=>put([[k]],[k]));
 else put(t.split('+').map(c=>c.split('/')),t.split(/[+/]/))});
Object.keys(P).forEach(i=>{if(!at[i]&&i in gen)put([[i,...mates(i).filter(m=>!at[m])]],[i])});

const short=i=>P[i][0].replace(/ \(.*?\)|,.*/g,'');
const card=(i,u)=>`<button class="p${line.has(i)?' l':''}${mum.has(i)?' m':''}${u.blood.includes(i)?'':' sp'}${UNSURE.has(i)?' un':''}" data-p="${i}">${line.has(i)?face(i):''}<span>${short(i)}${P[i][2]?`<small>${P[i][2]}</small>`:''}</span></button>`;
const all=rows.flat();
host.innerHTML=`<div class="sz"><div class="gls">${ROWS.map(r=>`<b>${r}</b>`).join('')}</div><div class="ch"><svg aria-hidden="true"></svg>${[...rows].reverse().flat().map(u=>`<div class="u" data-u="${all.indexOf(u)}">${u.cols.map(c=>`<div class="col">${c.map(i=>card(i,u)).join('')}</div>`).join('')}</div>`).join('')}</div></div>`;
const sz=host.firstChild,ch=sz.lastChild,svg=ch.firstChild,labels=[...sz.firstChild.children];
all.forEach((u,n)=>{u.el=ch.querySelector(`[data-u="${n}"]`);u.el.style.width=u.w+'px'});

// where a family's line leaves its parents: between a side-by-side couple, else under the parent
const fams=F.filter(f=>f[2].length).map(f=>{const [a,b]=f[0]&&f[1]?[at[f[0]],at[f[1]]]:[at[f[0]||f[1]]];
 return {u:a.u,off:b&&b.n!==a.n?(a.off+b.off)/2:a.off,pair:b&&b.n!==a.n,n:a.n,kids:f[2],lead:f[2].find(k=>line.has(k))}});
const px=i=>at[i].u.x+at[i].off,ax=f=>f.u.x+f.off;

// Each unit wants to sit under its parents and over its children. Solve row by row, keeping the order and the gaps.
const place=()=>{
 rows.forEach(r=>{let c=0;r.forEach((u,n)=>{const v=r[n-1];if(v)c+=v.w+20;u.cum=c;u.x=c})});
 const pulls=new Map(all.map(u=>[u,[]]));
 fams.forEach(f=>f.kids.forEach(k=>{const w=(k===f.lead&&gen[k]?5:1)*(new Set(f.kids.map(j=>at[j].u)).size>1?1:4);pulls.get(at[k].u).push([()=>ax(f)-at[k].off,w]);pulls.get(f.u).push([()=>px(k)-f.off,w])}));
 for(let n=0,move=9;n<3000&&move>.02;n++){move=0;
  for(const r of rows){const st=[];
   r.forEach(u=>{let s=0,w=0;pulls.get(u).forEach(([t,q])=>{s+=t()*q;w+=q});if(!w){s=u.x*.01;w=.01}
    let b={z:s/w-u.cum,w,us:[u]};while(st.length&&st.at(-1).z>=b.z){const a=st.pop();b={z:(a.z*a.w+b.z*b.w)/(a.w+b.w),w:a.w+b.w,us:[...a.us,...b.us]}}st.push(b)});
   st.forEach(b=>b.us.forEach(u=>{const x=b.z+u.cum;move=Math.max(move,Math.abs(x-u.x));u.x=x}))}}
 const lo=Math.min(...all.map(u=>u.x));all.forEach(u=>u.x+=pad-lo)};
place();

let size;
const draw=()=>{const top=[],h=rows.map(r=>Math.max(...r.map(u=>u.h=u.el.offsetHeight)));let y=40;
 for(let g=rows.length-1;g>=0;g--){top[g]=y;y+=h[g]+gap}
 all.forEach(u=>{u.el.style.transform=`translate(${u.x}px,${top[u.g]}px)`});
 size=[Math.max(...all.map(u=>u.x+u.w))+30,y-gap+26];
 const seg=(d,c='')=>`<path d="${d}"${c&&` class="${c}"`}/>`;let out='';
 all.filter(u=>u.cols.length>1).forEach(u=>{const m=top[u.g]+Math.min(...[...u.el.children].map(c=>c.offsetHeight))/2;u.join=m;
  out+=seg(`M${u.x+W} ${m-2.5}h${JOIN}M${u.x+W} ${m+2.5}h${JOIN}`,mum.has(u.cols[0][0])?'j m':'j')});
 rows.forEach((r,g)=>{const used=[];
  fams.filter(f=>f.u.g===g+1).map(f=>{let a=ax(f),xs=[...new Set(f.kids.map(k=>Math.round(px(k)*10)/10))];
   if(xs.length===1&&Math.abs(a-xs[0])<50){if(f.pair)xs=[a];else a=xs[0]} // near enough to draw straight down
   return {f,a,xs,l:Math.min(a,...xs),r:Math.max(a,...xs)}})
  .sort((p,q)=>q.r-q.l-p.r+p.l).forEach(b=>{let n=0;while((used[n]||=[]).some(o=>o.l<b.r+12&&b.l<o.r+12))n++;used[n].push(b);b.n=n;
   const t=top[g]-gap,yy=b.n?top[g]-gap*.3:top[g]-gap*.62,y0=b.f.pair?b.f.u.join+2.5:top[g+1]+b.f.u.el.children[b.f.n].offsetHeight,e=top[g];
   const down=b.xs.map(x=>`M${x} ${yy}V${e}`).join(''),un=b.f.kids.some(k=>UNSURE.has(k))||b.f.u.cols[0].some(i=>UNSURE.has(i))?'q':'';
   out+=seg(`M${b.a} ${t}V${yy}${down}`,'halo')+seg(`M${b.a} ${y0}V${yy}M${b.l} ${yy}H${b.r}${down}`,un);
   if(b.f.lead)out+=seg(`M${b.a} ${y0}V${yy}H${b.xs.length>1?px(b.f.lead):b.xs[0]}V${e}`,`d${mum.has(b.f.lead)?' m':''} ${un}`)})});
 svg.setAttribute('width',size[0]);svg.setAttribute('height',size[1]);svg.innerHTML=out;ch.style.width=size[0]+'px';ch.style.height=size[1]+'px';
 labels.forEach((l,g)=>l.y=top[g]);scale(s)};

let s=1;
const scale=(n,cx=host.clientWidth/2,cy=host.clientHeight/2)=>{n=Math.min(2,Math.max(fitScale(),n));
 const x=(host.scrollLeft+cx)/s,y=(host.scrollTop+cy)/s;s=n;ch.style.transform=`scale(${s})`;sz.style.width=size[0]*s+'px';sz.style.height=size[1]*s+'px';
 labels.forEach(l=>{l.style.top=l.y*s+'px';l.style.fontSize=Math.min(14,pad*s/6.5)+'px';l.hidden=s<.3});sz.style.marginTop=Math.max(0,(host.clientHeight-size[1]*s)/2)+'px';host.scrollLeft=x*s-cx;host.scrollTop=y*s-cy};
const fitScale=()=>Math.min(1,(host.clientWidth-2)/size[0]);
draw();
return {draw,scale,get s(){return s},get size(){return size},fit:()=>scale(0),
 // puts person i in the middle, with the top of person j's row at a fraction fy of the height
 centre:(i,j,fy)=>{host.scrollLeft=px(i)*s-host.clientWidth/2;host.scrollTop=labels[gen[j]].y*s-host.clientHeight*fy}};
}
