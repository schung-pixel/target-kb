"use strict";
// 단백질 상호작용(PPI): IntAct 상호작용 유형으로 나눈 층별 모식도. Open Targets에서 실시간 조회하며 저장하지 않는다.
const PPI=(()=>{
const API="https://api.platform.opentargets.org/api/v4/graphql";
const SIZE=3000,MAXPAGE=5,FIRST=9,STEP=60;
const NODE="targetB{id approvedSymbol}";
const Q_INTACT=`query($id:String!,$i:Int!){target(ensemblId:$id){approvedSymbol interactions(sourceDatabase:intact,page:{index:$i,size:${SIZE}}){count rows{score ${NODE} evidences{interactionTypeShortName interactionDetectionMethodShortName pubmedId}}}}}`;
const Q_STRING=`query($id:String!){target(ensemblId:$id){interactions(sourceDatabase:string,page:{index:0,size:200}){count rows{score ${NODE}}}}}`;
// 직접 결합 아래에는 효소 반응(인산화 등)도 넣는다. PSI-MI에서 직접 상호작용의 하위 유형이다.
const DIRECT=/^direct interaction$|phosphorylation|phosphotransfer|enzymatic|cleavage|ubiquitin|acetyl|methyl|sumoyl|neddyl|adp.?ribosyl|disulfide|covalent|transglutamin|hydroxylat|glycosyl|palmitoyl|amidation|lipid addition|[a-z]+ation reaction/i;
const TIER=[L("직접 결합","Direct interaction"),L("물리적 회합","Physical association"),L("근접, 연관","Proximity or association")];
const CACHE=new Map();

async function gql(query,variables){
  for(let i=0;;i++){
    try{
      const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});
      if(!r.ok)throw new Error("HTTP "+r.status);
      const j=await r.json();
      if(j.errors||!j.data)throw new Error("GraphQL");
      return j.data;
    }catch(e){if(i>=2)throw e;await new Promise(ok=>setTimeout(ok,1200*(i+1)))}
  }
}
const kindOf=t=>t&&DIRECT.test(t)?0:t==="physical association"?1:2;

async function intact(id){
  const rows=[];let count=0,symbol="";
  for(let i=0;i<MAXPAGE;i++){
    const t=(await gql(Q_INTACT,{id,i})).target;
    if(!t)break;
    symbol=t.approvedSymbol;
    const x=t.interactions;if(!x)break;
    count=x.count;rows.push(...x.rows);
    if(rows.length>=count||!x.rows.length)break;
  }
  const m=new Map();let self=false,unmapped=0;
  rows.forEach(r=>{
    const b=r.targetB;
    if(!b){unmapped++;return}
    if(b.id===id){self=true;return}
    let a=m.get(b.id);
    if(!a)m.set(b.id,a={id:b.id,s:b.approvedSymbol,score:0,kind:2,pm:new Set(),me:new Set(),ty:new Set()});
    a.score=Math.max(a.score,r.score||0);
    (r.evidences||[]).forEach(e=>{
      const ty=e.interactionTypeShortName;
      if(ty){a.ty.add(ty);a.kind=Math.min(a.kind,kindOf(ty))}
      if(e.pubmedId&&/^\d+$/.test(e.pubmedId))a.pm.add(e.pubmedId);
      if(e.interactionDetectionMethodShortName)a.me.add(e.interactionDetectionMethodShortName);
    });
  });
  const list=[...m.values()].sort((a,b)=>b.score-a.score||b.pm.size-a.pm.size||a.s.localeCompare(b.s));
  return {symbol,count,read:rows.length,list,self,unmapped,ids:new Set(m.keys())};
}
async function string(id){
  const x=((await gql(Q_STRING,{id})).target||{}).interactions;
  const m=new Map();
  ((x&&x.rows)||[]).forEach(r=>{const b=r.targetB;if(b&&b.id!==id&&!m.has(b.id))m.set(b.id,{id:b.id,s:b.approvedSymbol,score:r.score,only:true})});
  return {count:x?x.count:0,list:[...m.values()]};
}
function fetchAll(id){
  if(!CACHE.has(id))CACHE.set(id,Promise.all([intact(id),string(id).catch(()=>null)]).then(([i,s])=>{
    if(!s)CACHE.delete(id);
    return {i,s};
  }).catch(e=>{CACHE.delete(id);throw e}));
  return CACHE.get(id);
}

const href=(a,kb)=>kb.has(a.s)?"#/t/"+encodeURIComponent(a.s):"#/o/"+a.id;
const nodeSub=a=>a.only?`${a.score.toFixed(2)}`:`${a.score.toFixed(2)}, ${L(`${a.pm.size}편`,`${a.pm.size} ${a.pm.size===1?"paper":"papers"}`)}`;
const node=a=>`<button type="button" class="ppi-nd" data-id="${a.id}" aria-expanded="false" lang="en">${raw(a.s)}<small>${nodeSub(a)}</small></button>`;
function detail(a,kb){
  const pm=[...a.pm].sort((x,y)=>y-x),me=[...a.me].sort(),ty=[...(a.ty||[])].sort();
  const link=p=>`<a href="https://pubmed.ncbi.nlm.nih.gov/${p}/" target="_blank" rel="noopener noreferrer">${p}</a>`;
  return `<div class="ppi-top"><b lang="en">${raw(a.s)}</b><a href="${href(a,kb)}">${kb.has(a.s)?L("타깃 페이지","Target page"):L("Open Targets 조회","Open Targets view")} ›</a></div>`
    +(a.only?`<div>${L("STRING 점수","STRING score")} ${a.score.toFixed(3)}. ${L("연관의 신뢰도이며 결합 근거는 IntAct에서 확인되지 않습니다.","Confidence of an association. IntAct has no binding evidence for this pair.")}</div>`
      :`<div>${L("IntAct MI 점수","IntAct MI score")} ${a.score.toFixed(2)}</div>
        <div><span class="k">${L("유형","Types")}</span> <span lang="en">${raw(ty.join(", ")||"-")}</span></div>
        <div><span class="k">${L("검출법","Methods")}</span> <span lang="en">${raw(me.join(", ")||"-")}</span></div>
        <div><span class="k">PMID</span> ${pm.slice(0,8).map(link).join(", ")||"-"}${pm.length>8?L(` 외 ${pm.length-8}편`,` and ${pm.length-8} more`):""}</div>`);
}
// 한 층의 상대 대부분이 논문 한 편에서만 나온 경우를 알린다. 대규모 선별 한 건이 층을 채우는 타깃이 있다.
function oneStudy(list){
  const c=new Map();
  list.forEach(a=>{if(a.pm&&a.pm.size===1){const p=a.pm.values().next().value;c.set(p,(c.get(p)||0)+1)}});
  const top=[...c].sort((a,b)=>b[1]-a[1])[0];
  if(!top||list.length<10||top[1]*2<list.length)return "";
  const [p,m]=top,link=`<a href="https://pubmed.ncbi.nlm.nih.gov/${p}/" target="_blank" rel="noopener noreferrer">PMID ${p}</a>`;
  return `<div class="warn ppi-one">${L(`${list.length}개 중 ${m}개는 논문 한 편(${link})에서만 보고되었습니다.`,`${m} of ${list.length} partners come from a single paper only (${link}).`)}</div>`;
}
function tier(box,list,title,cls,kb){
  if(!list.length)return;
  box.insertAdjacentHTML("beforeend",`<div class="ppi-stem"></div><div class="ppi-tier ${cls}"><h4>${title}</h4>${oneStudy(list)}<div class="ppi-nodes"></div><button type="button" class="ppi-more" hidden></button></div>`);
  const el=box.lastElementChild,grid=el.querySelector(".ppi-nodes"),more=el.querySelector(".ppi-more");
  const byId=new Map(list.map(a=>[a.id,a]));
  let shown=0,open=null;
  const close=()=>{if(!open)return;open.panel.remove();open.btn.setAttribute("aria-expanded","false");open=null};
  const add=n=>{
    close();
    const next=list.slice(shown,shown+n);shown+=next.length;
    grid.insertAdjacentHTML("beforeend",next.map(node).join(""));
    const left=list.length-shown;
    more.hidden=!left;
    if(left)more.textContent=L(`${Math.min(left,STEP)}개 더 보기 (남은 ${left}개) ›`,`Show ${Math.min(left,STEP)} more (${left} left) ›`);
  };
  more.onclick=()=>add(STEP);
  grid.onclick=e=>{
    const btn=e.target.closest(".ppi-nd");if(!btn)return;
    const same=open&&open.btn===btn;close();if(same)return;
    const panel=document.createElement("div");panel.className="ppi-info";panel.id="ppi-i-"+btn.dataset.id+"-"+cls;
    panel.innerHTML=detail(byId.get(btn.dataset.id),kb);
    // 누른 상자가 있는 줄 끝에 근거를 펼친다.
    let last=btn;while(last.nextElementSibling&&last.nextElementSibling.offsetTop===btn.offsetTop)last=last.nextElementSibling;
    last.after(panel);btn.setAttribute("aria-expanded","true");btn.setAttribute("aria-controls",panel.id);open={btn,panel};
  };
  add(FIRST);
}
function draw(box,{i,s},sym,kb){
  const only=s?s.list.filter(a=>!i.ids.has(a.id)):[];
  const n=v=>v.toLocaleString("en-US");
  if(!i.list.length&&!only.length){
    box.innerHTML=`<div class="empty">${s?L("IntAct와 STRING에 사람 단백질 상대가 없습니다.","IntAct and STRING list no human partner protein."):L("IntAct에 사람 단백질 상대가 없습니다. STRING은 불러오지 못했습니다.","IntAct lists no human partner protein. STRING could not be loaded.")}</div>`;return;
  }
  box.innerHTML=`<div class="sub">${L(`IntAct 상대 단백질 ${n(i.list.length)}개 (상호작용 ${n(i.count)}건). 상자의 숫자는 MI 점수(0에서 1)와 논문 수입니다.`,`${n(i.list.length)} IntAct partner proteins (${n(i.count)} interactions). Boxes show the MI score (0 to 1) and number of papers.`)}${i.self?L(" 자기 결합 보고가 있습니다."," Self-interaction is reported."):""}</div><div class="ppi-hub" lang="en">${raw(sym)}</div>`;
  TIER.forEach((t,k)=>{const a=i.list.filter(x=>x.kind===k);tier(box,a,`${t} (${n(a.length)})`,"t"+k,kb)});
  if(!i.list.length)box.insertAdjacentHTML("beforeend",`<div class="ppi-stem"></div><div class="empty" style="text-align:center">${L("IntAct에 사람 단백질 상대가 없습니다.","IntAct lists no human partner protein.")}</div>`);
  tier(box,only,L(`STRING 기능 연관만, IntAct에 없음 (${only.length})`,`STRING association only, not in IntAct (${only.length})`),"t3",kb);
  const notes=[
    L("층은 상대별 IntAct 상호작용 유형 중 가장 직접적인 것으로 나눕니다. 직접 결합에는 인산화 같은 효소 반응과, 단백질 조각을 쓴 시험관 실험(holdup 등)도 포함됩니다. 근접, 연관은 결합의 직접 근거가 아닙니다.","Each partner sits in the tier of its most direct IntAct interaction type. Direct interaction includes enzymatic reactions such as phosphorylation, and in vitro assays on protein fragments (such as holdup). Proximity or association is not direct evidence of binding."),
    s?L(`STRING 층은 점수 상위 200건(전체 ${n(s.count)}건)만 대조했습니다. 점수는 연관의 신뢰도이며 물리적 결합이 아닙니다.`,`The STRING tier compares only the top 200 rows by score (of ${n(s.count)}). The score is confidence of an association, not physical binding.`):L("STRING은 불러오지 못했습니다.","STRING could not be loaded."),
    i.unmapped?L(`사람 유전자에 대응되지 않는 ${n(i.unmapped)}건은 뺐습니다.`,`${n(i.unmapped)} rows without a human gene are left out.`):"",
    i.read<i.count?L(`IntAct ${n(i.count)}건 중 ${n(i.read)}건만 읽었습니다.`,`Only ${n(i.read)} of ${n(i.count)} IntAct rows were read.`):"",
    L("출처: Open Targets Platform, 실시간 조회","Source: Open Targets Platform, queried live")
  ];
  box.insertAdjacentHTML("beforeend",`<div class="sub ppi-foot">${notes.filter(Boolean).join("<br>")}</div>`);
}
const block=()=>`<div class="ppi"></div>`;
// 화면에 가까워질 때 한 번만 조회한다. 큰 타깃은 수백 KB이고 몇 초 걸린다.
function attach(el,id,sym,kbSyms){
  if(!el)return;
  if(!id){el.innerHTML=`<div class="empty">${L("자료 없음","No data")}</div>`;return}
  const kb=new Set(kbSyms);
  const run=async()=>{
    el.innerHTML=`<div class="muted" role="status">${L("상호작용 자료를 불러오는 중","Loading interaction data")}</div>`;
    let d;
    try{d=await fetchAll(id)}
    catch(e){
      el.innerHTML=`<div class="warn" role="alert">${L("상호작용 자료를 불러오지 못했습니다. 연결 상태를 확인하십시오.","Could not load interaction data. Check your connection.")}</div><button type="button" class="btn">${L("다시 시도","Retry")}</button>`;
      el.querySelector("button").onclick=run;return;
    }
    if(!el.isConnected)return;
    draw(el,d,sym||d.i.symbol,kb);
    if(!d.s){
      el.insertAdjacentHTML("beforeend",`<button type="button" class="btn">${L("STRING 다시 불러오기","Retry STRING")}</button>`);
      el.lastElementChild.onclick=run;
    }
  };
  el.innerHTML=`<div class="muted">${L("상호작용 자료는 이 위치에 오면 조회합니다.","Interaction data loads when you reach this point.")}</div>`;
  if(!("IntersectionObserver" in window)){run();return}
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();run()}},{rootMargin:"200px"});
  io.observe(el);
}
return {block,attach};
})();
