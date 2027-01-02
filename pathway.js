"use strict";
// 경로 다이어그램: 조절 관계 모식도(타깃 파일의 auto_network)와 Reactome 경로 목록, 원본 경로도.
const PW=(()=>{
const RC="https://reactome.org/ContentService";
const W=390,NW=128,NH=36,RH=62,COLS=2;
const CAP=[9,1,9,6];
let NODES=null;
const nodes=async()=>{if(!NODES){try{const r=await fetch("data/pathway/nodes.json");if(r.ok)NODES=await r.json()}catch(e){}}return NODES||{}};
const json=async u=>{const r=await fetch(u);if(r.status===404)return null;if(!r.ok)throw new Error("HTTP "+r.status);return r.json()};

// ---- 모식도 ----
function layout(sym,edges,info){
  const rank=new Map([[sym,1]]),over=new Set();
  const count=r=>[...rank.values()].filter(v=>v===r).length;
  const put=(n,r)=>{if(rank.has(n))return;if(count(r)>=CAP[r]){over.add(n);return}rank.set(n,r)};
  edges.forEach(e=>{if(e.target===sym)put(e.source,0)});
  edges.forEach(e=>{if(e.source===sym)put(e.target,2)});
  edges.forEach(e=>{if(e.source!==sym&&rank.get(e.source)===2)put(e.target,3)});
  if(rank.size<2)return null;
  const comp=n=>(info[n]||["c"])[0],type=n=>(info[n]||["c","g"])[1];
  // 막 타깃의 세포질 조절 인자는 막 안쪽에 붙여 타깃 위에 두고, 세포질 타깃의 하위 막 단백질은 타깃 아래에 둔다.
  const tc=comp(sym),ORD="emcn";
  const zone=n=>{const c=comp(n),r=rank.get(n);
    if(type(n)==="d"&&tc!=="e"&&tc!=="m"&&String(n).match(/nib|strant|xifen|lisib|racib|gabine/i))return tc;// 세포 안에서 작용하는 저분자
    if(r===0&&tc==="m"&&c==="c")return "m";
    if(r>1&&tc!=="n"&&ORD.indexOf(c)<ORD.indexOf(tc))return tc;
    return c};
  const pos=new Map(),bands=[];let y=0;
  ["e","m","c","n"].forEach(c=>{
    const rows=[];
    [0,1,2,3].forEach(r=>{
      const a=[...rank.keys()].filter(n=>zone(n)===c&&rank.get(n)===r);
      for(let i=0;i<a.length;i+=COLS)rows.push(a.slice(i,i+COLS));
    });
    // 막은 비어 있어도 그린다. 세포외와 핵은 노드가 있을 때만 이름을 보인다.
    const pad={e:18,m:32,c:18,n:30}[c];
    const h=rows.length?rows.length*RH+pad+(c==="n"?14:c==="m"?6:0):{e:26,m:40,c:40,n:40}[c];
    rows.forEach((a,i)=>a.forEach((n,k)=>{
      const span=c==="n"?W-40:W,off=c==="n"?20:0;
      // 가운데 세로줄은 연결선 자리로 비운다. 타깃과, 혼자인 상·하위 노드만 가운데에 둔다.
      const alone=a.length===1&&(n===sym||count(rank.get(n))===1);
      const cols=alone?1:2,col=alone?0:a.length===2?k:(i%2);
      pos.set(n,{x:off+span*(col+.5)/cols,y:y+pad+i*RH+NH/2,r:rank.get(n),row:y+i,t:type(n),out:over});
    }));
    bands.push({c,y,h});y+=h;
  });
  const seen=new Set(),links=[];
  edges.forEach(e=>{
    const k=e.source+">"+e.target+">"+e.effect;
    if(e.source!==e.target&&pos.has(e.source)&&pos.has(e.target)&&!seen.has(k)){seen.add(k);links.push(e)}
  });
  return {pos,bands,links,height:y,over:over.size};
}
function path(a,b){
  const dy=b.y-a.y,dx=b.x-a.x;
  if(Math.abs(dy)<NH){
    if(Math.abs(dx)<W/2.2){const s=Math.sign(dx)||1;return `M${a.x+s*NW/2} ${a.y} L${b.x-s*(NW/2+2)} ${b.y}`}
    return `M${a.x} ${a.y+NH/2} C${a.x} ${a.y+NH+16} ${b.x} ${b.y+NH+16} ${b.x} ${b.y+NH/2+2}`;
  }
  const s=Math.sign(dy),y1=a.y+s*NH/2,y2=b.y-s*(NH/2+2),m=(y1+y2)/2;
  return `M${a.x} ${y1} C${a.x} ${m} ${b.x} ${m} ${b.x} ${y2}`;
}
// 타깃에서 아래로 내려가는 선은 가운데 줄기에서 갈라진다.
function trunk(a,b){
  if(b.y<=a.y+NH||Math.abs(b.x-a.x)<NW/2+4)return path(a,b);
  const s=Math.sign(b.x-a.x),r=10;
  return `M${a.x} ${a.y+22} V${b.y-r} Q${a.x} ${b.y} ${a.x+s*r} ${b.y} H${b.x-s*(NW/2+2)}`;
}
function wrap(t){
  if(t.length<=17)return [t];
  let cut=t.lastIndexOf(" ",15);if(cut<6)cut=15;
  const rest=t.slice(cut).trim();
  return [t.slice(0,cut),rest.length>17?rest.slice(0,16)+"…":rest];
}
const STYLE={"활성화":["act",""],"억제":["inh",""],"결합":["bind",""],"미확인":["act","5 4"]};
function svg(sym,g){
  const band={e:["#fff",L("세포외","Extracellular")],m:["#f7dfae",L("세포막","Membrane")],c:["#fdf8ee",L("세포질","Cytoplasm")],n:["#fdf8ee",L("핵","Nucleus")]};
  const dots=(y)=>Array.from({length:33},(_,i)=>`<circle cx="${6+i*12}" cy="${y}" r="4.5" fill="#e3a93f"/>`).join("");
  let s=`<svg viewBox="0 0 ${W} ${g.height}" role="img" aria-label="${esc(sym)} ${L("조절 관계 모식도","regulatory schematic")}">
<defs><marker id="pw-act" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3f6f55"/></marker><marker id="pw-inh" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M4 0h2.6v10H4z" fill="#b3362b"/></marker><marker id="pw-bind" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><circle cx="5" cy="5" r="4" fill="#6b6e7c"/></marker></defs>`;
  g.bands.forEach(b=>{
    s+=`<rect y="${b.y}" width="${W}" height="${b.h}" fill="${band[b.c][0]}"/>`;
    if(b.c==="m")s+=dots(b.y+5)+dots(b.y+b.h-5);
    if(b.c==="n")s+=`<ellipse cx="${W/2}" cy="${b.y+b.h/2}" rx="${W/2-4}" ry="${b.h/2-2}" fill="#dfe3f5" stroke="#8d93c4" stroke-width="2"/>`;
    s+=`<text x="${b.c==="n"?W/2:8}" y="${b.y+(b.c==="m"?22:16)}" ${b.c==="n"?'text-anchor="middle"':""} font-size="11" fill="#6d5a36">${band[b.c][1]}</text>`;
  });
  [...g.links].sort((a,b)=>(a.effect==="억제")-(b.effect==="억제")).forEach(e=>{
    const [m,dash]=STYLE[e.effect]||STYLE["미확인"],col={act:"#3f6f55",inh:"#b3362b",bind:"#6b6e7c"}[m];
    s+=`<path d="${(e.source===sym?trunk:path)(g.pos.get(e.source),g.pos.get(e.target))}" fill="none" stroke="${col}" stroke-width="1.7" ${dash?`stroke-dasharray="${dash}"`:""} marker-end="url(#pw-${m})" opacity=".85"><title>${esc(tr(e.source))} → ${esc(tr(e.target))}: ${esc(tr(e.effect))} (${esc(e.db)} ${esc(e.db_id||"")})</title></path>`;
  });
  g.pos.forEach((p,n)=>{
    const full=String(tr(n)).replace(/\s*\(R-HSA-\d+\)/g,""),self=n===sym,lines=wrap(full),w=self?132:NW,h=self?44:NH;
    const look=self?["#3f3fae","#1d1d6e","#fff"]:p.t==="d"?["#fff3d6","#a86b00","#6b4400"]:p.t==="p"?["#fff","#8a8da0","#3b3d4d"]:p.t==="s"?["#f3f0ff","#7c6fd0","#3d3480"]:p.r===0?["#e8f5ee","#1f7a4d","#14563a"]:["#eef0fb","#3b3f8f","#2a2e70"];
    s+=`<g><title>${esc(full)}</title><rect x="${p.x-w/2}" y="${p.y-h/2}" width="${w}" height="${h}" rx="${p.t==="p"?7:p.t==="d"?4:h/2}" fill="${look[0]}" stroke="${look[1]}" stroke-width="${self?2.5:1.4}" ${p.t==="p"?'stroke-dasharray="4 3"':""}/>`
      +lines.map((t,i)=>`<text x="${p.x}" y="${p.y+4.5+(i-(lines.length-1)/2)*13}" text-anchor="middle" font-size="${self?16:lines.length>1||t.length>15?11:13}" font-weight="${self?800:620}" fill="${look[2]}">${esc(t)}</text>`).join("")+`</g>`;
  });
  return s+"</svg>";
}
function legend(g,sym){
  const key=(c,t)=>`<span><i style="background:${c}"></i>${t}</span>`;
  const t=new Set(g.links.map(e=>e.effect)),y=new Set([...g.pos.values()].map(p=>p.t));
  return `<div class="pw-lg">${t.has("활성화")?key("#3f6f55",L("→ 활성화","→ Activation")):""}${t.has("억제")?key("#b3362b",L("⊣ 억제","⊣ Inhibition")):""}${t.has("결합")?key("#6b6e7c",L("● 결합","● Binding")):""}${t.has("미확인")?key("#9aa",L("점선: 방향 미확인","Dashed: direction unverified")):""}${y.has("d")?key("#a86b00",L("약물","Drug")):""}${y.has("p")?key("#8a8da0",L("점선 상자: 경로, 과정","Dashed box: pathway or process")):""}</div>
<div class="sub">${L("타깃 파일의 조절 관계(SIGNOR, Reactome, WikiPathways)로 그린 요약입니다. 위치는 UniProt 세포 내 위치를 따릅니다.","A summary drawn from this target's regulatory edges (SIGNOR, Reactome, WikiPathways). Positions follow UniProt subcellular location.")}${g.over?L(` ${g.over}개 노드는 그림에서 뺐습니다. 아래 간선 표에 있습니다.`,` ${g.over} nodes are left out of the figure; see the edge table below.`):""}</div>`;
}

// ---- Reactome 경로 목록 ----
async function pathways(box,acc,curated){
  box.innerHTML=`<div class="muted" role="status">${L("Reactome 경로를 불러오는 중","Loading Reactome pathways")}</div>`;
  let a;
  try{a=acc?await json(`${RC}/data/mapping/UniProt/${encodeURIComponent(acc)}/pathways?species=9606`):null}
  catch(e){box.innerHTML=`<div class="warn" role="alert">${L("Reactome 경로를 불러오지 못했습니다. 연결 상태를 확인하십시오.","Could not load Reactome pathways. Check your connection.")}</div><button type="button" class="btn">${L("다시 시도","Retry")}</button>`;box.querySelector("button").onclick=()=>pathways(box,acc,curated);return}
  if(!a||!a.length){box.innerHTML=`<div class="empty">${L("Reactome에 이 타깃의 경로가 없습니다.","Reactome has no pathway for this target.")}</div>`;return}
  const at=p=>{const i=curated.indexOf(p.stId);return i<0?999:i};
  a.sort((x,y)=>at(x)-at(y)||(x.isInDisease-y.isInDisease)||x.displayName.localeCompare(y.displayName));
  const row=(p,i)=>`<button type="button" class="pw-row"${i>=5?" hidden":""} data-i="${i}"><span lang="en">${esc(p.displayName)}</span><em>${L("경로도","Diagram")} ›</em></button>`;
  box.innerHTML=`<h4>${L(`Reactome 경로 ${a.length}건`,`Reactome pathways (${a.length})`)}</h4><div class="pw-list">${a.map(row).join("")}</div>${a.length>5?`<button type="button" class="btn pw-more">${L(`나머지 ${a.length-5}건 보기`,`Show ${a.length-5} more`)}</button>`:""}`;
  const more=box.querySelector(".pw-more");
  if(more)more.onclick=()=>{box.querySelectorAll(".pw-row[hidden]").forEach(e=>e.hidden=false);more.remove()};
  box.querySelectorAll(".pw-row").forEach(b=>b.onclick=()=>viewer(a[+b.dataset.i],acc));
}

// ---- 원본 경로도 ----
// 하위 경로는 자체 그림이 없어 그림이 있는 가장 가까운 상위 경로에서 강조한다.
async function diagramOf(p){
  if(p.hasDiagram)return {id:p.stId,name:p.displayName};
  const lines=await json(`${RC}/data/event/${p.stId}/ancestors`);
  const hit=((lines||[])[0]||[]).find(x=>x.hasDiagram);
  return hit?{id:hit.stId,name:hit.displayName}:{id:p.stId,name:p.displayName};
}
async function load(p,acc){
  const d=await diagramOf(p);
  let sel=[];
  try{const f=await json(`${RC}/search/diagram/${d.id}/flag?query=${encodeURIComponent(acc)}`);sel=((f&&f.occurrences)||[]).filter(x=>x.startsWith("R-HSA-")).slice(0,40)}catch(e){}
  const r=await fetch(`${RC}/exporter/diagram/${d.id}.svg`+(sel.length?"?"+sel.map(x=>"sel="+x).join("&"):""));
  if(!r.ok)throw new Error("HTTP "+r.status);
  const doc=new DOMParser().parseFromString(await r.text(),"image/svg+xml"),root=doc.documentElement;
  // Reactome은 선택한 노드를 투명한 파란 외곽선으로 남긴다. 그 위에 눈에 띄는 테두리를 덧그린다.
  const marks=[...root.querySelectorAll('path[fill="rgb(1,105,217)"][fill-opacity="0"]')];
  let first=null;
  marks.forEach(m=>{
    const c=m.cloneNode();c.setAttribute("stroke","#ff5a00");c.setAttribute("stroke-width","12");c.setAttribute("stroke-opacity",".95");c.setAttribute("fill","none");
    m.parentNode.appendChild(c);
    const xy=(c.getAttribute("d")||"").match(/M\s*([\d.]+)\s+([\d.]+)/);if(xy&&(!first||+xy[1]<first[0]))first=[+xy[1],+xy[2]];
  });
  const vb=(root.getAttribute("viewBox")||"0 0 1600 1000").split(/\s+/).map(Number);
  return {d,vb,first,n:marks.length,url:URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:"image/svg+xml"}))};
}
let DLG=null,OPEN=0;
function viewer(p,acc){
  if(!DLG){
    DLG=document.createElement("dialog");DLG.className="pw-dlg";document.body.appendChild(DLG);
    DLG.addEventListener("close",()=>{OPEN++;if(DLG.dataset.url)URL.revokeObjectURL(DLG.dataset.url);delete DLG.dataset.url;DLG.innerHTML=""});
    window.addEventListener("hashchange",()=>{if(DLG.open)DLG.close()});
  }
  const my=++OPEN,site=`https://reactome.org/PathwayBrowser/#/${p.stId}&FLG=${encodeURIComponent(acc)}`;
  DLG.innerHTML=`<div class="pw-top"><b lang="en">${esc(p.displayName)}</b><button type="button" class="btn" data-z="-1" aria-label="${L("축소","Zoom out")}">−</button><button type="button" class="btn" data-z="1" aria-label="${L("확대","Zoom in")}">+</button><button type="button" class="btn" data-z="0">${L("전체","Fit")}</button><button type="button" class="btn pri" data-x>${L("닫기","Close")}</button></div><div class="pw-note sub" role="status">${L("경로도를 불러오는 중","Loading diagram")}</div><div class="pw-view"></div><div class="pw-foot sub"><a href="${esc(site)}" target="_blank" rel="noopener noreferrer">${L("Reactome에서 열기","Open in Reactome")}</a>. Reactome, CC BY 4.0. ${L("주황 테두리는 이 앱에서 덧그렸습니다.","Orange outlines were added by this app.")}</div>`;
  DLG.querySelector("[data-x]").onclick=()=>DLG.close();
  if(!DLG.open)DLG.showModal();
  const view=DLG.querySelector(".pw-view"),note=DLG.querySelector(".pw-note");
  load(p,acc).then(x=>{
    if(my!==OPEN){URL.revokeObjectURL(x.url);return}
    DLG.dataset.url=x.url;
    const img=new Image();img.alt=x.d.name;
    const fit=()=>Math.min(view.clientWidth/x.vb[2],view.clientHeight/x.vb[3]);
    let k=Math.max(fit(),.45);
    const size=v=>{const cx=(view.scrollLeft+view.clientWidth/2)/k,cy=(view.scrollTop+view.clientHeight/2)/k;k=Math.min(2,Math.max(fit(),v));img.style.width=x.vb[2]*k+"px";view.scrollLeft=cx*k-view.clientWidth/2;view.scrollTop=cy*k-view.clientHeight/2};
    img.onload=()=>{if(x.first){view.scrollLeft=(x.first[0]-x.vb[0])*k-view.clientWidth/3;view.scrollTop=(x.first[1]-x.vb[1])*k-view.clientHeight/3}};
    img.style.width=x.vb[2]*k+"px";img.src=x.url;view.appendChild(img);
    DLG.querySelectorAll("[data-z]").forEach(b=>b.onclick=()=>size(+b.dataset.z>0?k*1.4:+b.dataset.z<0?k/1.4:fit()));
    note.textContent=(x.d.id!==p.stId?L(`상위 경로 "${x.d.name}" 그림입니다. `,`Shown within the parent diagram "${x.d.name}". `):"")+(x.n?L("주황 테두리가 이 타깃이 포함된 노드입니다.","Orange outlines mark nodes containing this target."):L("이 그림에서는 타깃 노드를 표시하지 못했습니다.","The target node could not be highlighted in this diagram."));
  }).catch(()=>{if(my===OPEN)note.textContent=L("경로도를 불러오지 못했습니다. 아래 링크에서 확인하십시오.","Could not load the diagram. Use the link below.")});
}

// ---- 화면에 붙이기 ----
const tr=s=>I18N.tr(s);
const block=()=>`<div class="pw"><div class="pw-fig"></div><div class="pw-rx"></div></div>`;
// 정리 완료 타깃. 모식도를 먼저 그리고 경로 목록을 붙인다.
async function curated(el,d,sym){
  if(!el)return;
  const ds=d.target_understanding.downstream_signaling||{},edges=((ds.auto_network||{}).edges)||[];
  const ids=[...new Set((JSON.stringify([(d.target_understanding.modulation_effects||{}).pathways,edges]).match(/R-HSA-\d+/g)||[]))];
  pathways(el.querySelector(".pw-rx"),(d.target.uniprot||[])[0],ids);
  const fig=el.querySelector(".pw-fig"),info=await nodes(),g=layout(sym,edges,info);
  fig.innerHTML=g?`<div class="pw-svg">${svg(sym,g)}</div>${legend(g,sym)}`:`<div class="empty">${L("모식도를 그릴 조절 관계가 아직 없습니다.","No regulatory edges yet to draw a schematic.")}</div>`;
  I18N.mark(fig,false);
}
// 실시간 조회 타깃. UniProt 번호는 Open Targets에서 받는다.
async function live(el,id){
  if(!el)return;
  let acc=null;
  try{
    const r=await fetch("https://api.platform.opentargets.org/api/v4/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:"query($id:String!){target(ensemblId:$id){proteinIds{id source}}}",variables:{id}})});
    const ids=(await r.json()).data.target.proteinIds;
    acc=(ids.find(x=>x.source==="uniprot_swissprot")||{}).id||null;
  }catch(e){el.querySelector(".pw-rx").innerHTML=`<div class="warn" role="alert">${L("Reactome 경로를 불러오지 못했습니다. 연결 상태를 확인하십시오.","Could not load Reactome pathways. Check your connection.")}</div>`;return}
  pathways(el.querySelector(".pw-rx"),acc,[]);
}
return {block,curated,live};
})();
