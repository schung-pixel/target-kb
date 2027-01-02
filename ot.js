"use strict";
// Open Targets 전 타깃 검색(정적 색인)과 실시간 조회. index.html의 $, esc를 함께 쓴다.
const OT=(()=>{
const API="https://api.platform.opentargets.org/graphql";
const SITE="https://platform.opentargets.org/target/";
const LIMIT=30;
const OKB=`<span class="bd ok">${L("정리 완료","Curated")}</span>`,QB=`<span class="bd q">${L("조회","Lookup")}</span>`;
let rows=null,byId=new Map(),kbAl=new Map(),loading=null,release="",kb=new Set();

// ---- 색인 ----
function setKb(symbols){kb=new Set(symbols)}
function load(){
  if(rows)return Promise.resolve(true);
  if(!loading)loading=fetch("data/ot/targets.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{
    release=j.release;const n=new Map();j.targets.forEach(t=>n.set(t[1],(n.get(t[1])||0)+1));
    rows=j.targets.map(t=>{const coding=j.biotypes[t[3]]==="protein_coding";
      return {id:t[0],s:t[1],n:t[2],b:j.biotypes[t[3]],al:t[4],coding,ls:t[1].toLowerCase(),ln:t[2].toLowerCase(),la:t[4].map(a=>a.toLowerCase()),kb:kb.has(t[1])&&(n.get(t[1])===1||coding)}});
    rows.forEach(r=>{byId.set(r.id,r);if(r.kb)kbAl.set(r.s,r.la)});
    return true}).catch(()=>{loading=null;return false});
  return loading;
}
const kbAlias=(sym,q)=>(kbAl.get(sym)||[]).some(a=>a===q||(q.length>1&&a.startsWith(q)));
function match(r,q){
  if(r.ls===q)return 0;
  if(r.la.includes(q))return 1;
  if(r.ls.startsWith(q))return 2;
  if(q.length>1&&r.la.some(a=>a.startsWith(q)))return 3;
  if(q.length>1&&r.ls.includes(q))return 4;
  if(q.length>2&&r.ln.includes(q))return 5;
  return -1;
}
function search(q){
  const hit=[];
  for(const r of rows){const m=match(r,q);if(m>=0)hit.push([m<2?0:1,r.kb?0:1,m,r.coding?0:1,r.s.length,r])}
  hit.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]||a[4]-b[4]||a[5].s.localeCompare(b[5].s));
  return hit.map(h=>h[5]);
}

// ---- 자동완성 목록 ----
function combo(input,box,kbList){
  let at=0,items=[],tm,seq=0;
  input.setAttribute("role","combobox");input.setAttribute("aria-expanded","false");input.setAttribute("aria-controls",box.id);input.setAttribute("aria-autocomplete","list");
  const close=()=>{++seq;box.hidden=true;input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant")};
  const mark=i=>{const o=box.querySelectorAll("[role=option]");if(!o.length)return;at=(i+o.length)%o.length;o.forEach((e,j)=>e.setAttribute("aria-selected",j===at));input.setAttribute("aria-activedescendant",o[at].id);o[at].scrollIntoView({block:"nearest"})};
  const opt=(x,i)=>`<a role="option" id="ac${i}" tabindex="-1" href="${x.href}" aria-selected="false"><b>${esc(x.s)}</b><span class="nm">${esc(x.n)}${x.via?` <span class="via">${L("별칭","alias")} ${esc(x.via)}</span>`:""}</span>${x.kb?OKB:QB}</a>`;
  async function show(){
    const q=input.value.trim().toLowerCase(),my=++seq;
    if(!q){close();return}
    if(!rows){box.hidden=false;box.innerHTML=`<div class="ac-n" role="status">${L("전 타깃 색인을 불러오는 중","Loading the target index")}</div>`}
    const ok=await load();if(my!==seq)return;
    let total,nkb,note="";
    if(ok){
      const hit=search(q);total=hit.length;nkb=hit.filter(r=>r.kb).length;
      items=hit.slice(0,LIMIT).map(r=>{const via=r.ls.includes(q)||r.ln.includes(q)?"":r.al[r.la.findIndex(a=>a.startsWith(q))];return {s:r.s,n:r.n,kb:r.kb,via,href:r.kb?"#/t/"+encodeURIComponent(r.s):"#/o/"+r.id}});
    }else{
      const hit=kbList().filter(t=>t.s.toLowerCase().includes(q)||t.n.toLowerCase().includes(q));total=nkb=hit.length;
      items=hit.slice(0,LIMIT).map(t=>({s:t.s,n:t.n,kb:true,href:"#/t/"+encodeURIComponent(t.s)}));
      note=L("전 타깃 색인을 불러오지 못해 정리 완료 타깃만 보입니다. ","The full index could not be loaded, so only curated targets are shown. ");
    }
    box.hidden=false;input.setAttribute("aria-expanded","true");
    box.innerHTML=`<div role="listbox" aria-label="${L("검색 결과","Search results")}">${items.map(opt).join("")}</div><div class="ac-n" role="status">${note}${total?L(`정리 ${nkb} / 조회 ${total-nkb}개`,`Curated ${nkb} / lookup ${total-nkb}`)+(total>items.length?L(`. 앞의 ${items.length}개만 표시, 더 입력하면 좁혀집니다`,`. First ${items.length} shown, type more to narrow`):""):L("일치하는 타깃이 없습니다","No matching target")}</div>`;
    mark(0);
  }
  input.addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(show,100)});
  input.addEventListener("focus",()=>{load();if(input.value.trim())show()});
  input.addEventListener("keydown",e=>{
    if(e.isComposing)return;
    if(e.key==="Escape"){if(!box.hidden){e.preventDefault();close()}return}
    if(box.hidden){if(e.key==="ArrowDown")show();return}
    if(e.key==="ArrowDown"){e.preventDefault();mark(at+1)}
    else if(e.key==="ArrowUp"){e.preventDefault();mark(at-1)}
    else if(e.key==="Enter"){const o=box.querySelectorAll("[role=option]")[at];if(o){e.preventDefault();location.hash=o.getAttribute("href");close()}}
  });
  box.addEventListener("pointermove",e=>{const o=e.target.closest("[role=option]");if(o){const i=[...box.querySelectorAll("[role=option]")].indexOf(o);if(i!==at)mark(i)}});
  box.addEventListener("mousedown",e=>e.preventDefault());
  input.addEventListener("blur",()=>setTimeout(()=>{if(document.activeElement!==input)close()},150));
}

// ---- 실시간 조회 ----
const Q={
  profile:`query($id:String!){meta{dataVersion{year month}} target(ensemblId:$id){approvedSymbol approvedName functionDescriptions tractability{label modality value} safetyLiabilities{event datasource literature effects{direction}} geneticConstraint{constraintType oe oeLower oeUpper} prioritisation{items{key value}}}}`,
  drugs:`query($id:String!){target(ensemblId:$id){drugAndClinicalCandidates(page:{index:0,size:200}){count rows{maxClinicalStage drug{id name drugType}}}}}`,
  diseases:`query($id:String!){target(ensemblId:$id){associatedDiseases(page:{index:0,size:200}){count rows{score disease{id name} datatypeScores{id score}}}}}`
};
const cache=new Map();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function gql(name,id){
  const key=name+id;if(cache.has(key))return cache.get(key);
  for(let i=0;;i++){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);let retry=false;
    try{
      const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:Q[name],variables:{id}}),signal:c.signal});
      if(!r.ok){retry=r.status===429||r.status>=500;throw new Error("HTTP "+r.status)}
      const j=await r.json();if(j.errors||!j.data)throw new Error("query");
      cache.set(key,j.data);return j.data;
    }catch(e){
      if(!(e.message||"").startsWith("HTTP")&&e.message!=="query")retry=navigator.onLine;
      if(!retry||i>=2)throw e;
      await wait(1000*3**i);
    }finally{clearTimeout(t)}
  }
}
const STAGE=L({APPROVAL:"승인",PHASE_4:"4상",PREAPPROVAL:"허가 심사",PHASE_3:"3상",PHASE_2_3:"2/3상",PHASE_2:"2상",PHASE_1_2:"1/2상",PHASE_1:"1상",EARLY_PHASE_1:"초기 1상",IND:"IND",PRECLINICAL:"전임상",WITHDRAWAL:"철회",UNKNOWN:"미확인"},{APPROVAL:"Approved",PHASE_4:"Phase 4",PREAPPROVAL:"Pre-approval",PHASE_3:"Phase 3",PHASE_2_3:"Phase 2/3",PHASE_2:"Phase 2",PHASE_1_2:"Phase 1/2",PHASE_1:"Phase 1",EARLY_PHASE_1:"Early phase 1",IND:"IND",PRECLINICAL:"Preclinical",WITHDRAWAL:"Withdrawn",UNKNOWN:"Unverified"});
const MOD=L({SM:"저분자",AB:"항체",PR:"PROTAC",OC:"기타 모달리티"},{SM:"Small molecule",AB:"Antibody",PR:"PROTAC",OC:"Other modalities"});
const DT=L({genetic_association:"유전 연관",somatic_mutation:"체세포 변이",clinical:"임상",affected_pathway:"경로",literature:"문헌",rna_expression:"RNA 발현",animal_model:"동물 모델",genetic_literature:"유전 문헌"},{genetic_association:"Genetic association",somatic_mutation:"Somatic mutation",clinical:"Clinical",affected_pathway:"Pathway",literature:"Literature",rna_expression:"RNA expression",animal_model:"Animal model",genetic_literature:"Genetic literature"});
const CON=L({lof:"LoF",mis:"Missense",syn:"동의 변이"},{lof:"LoF",mis:"Missense",syn:"Synonymous"});
const none=t=>`<div class="empty">${t||L("자료 없음","No data")}</div>`;
const num=(v,d=2)=>typeof v==="number"?v.toFixed(d):L("자료 없음","No data");
const link=(href,text)=>`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
function table(h,body){return `<div class="tbw"><table><thead><tr>${h.map(x=>`<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${body.map(r=>`<tr>${r.map((c,i)=>`<td data-l="${h[i]}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
const scoreNote=`<div class="sub" style="margin-top:6px">${L("Open Targets 연관 점수는 근거의 양과 강도를 모은 값이며 임상 성공확률이 아닙니다.","Open Targets association scores aggregate the amount and strength of evidence. They are not probabilities of clinical success.")}</div>`;
function diseaseTable(list,score){
  return table(L(["질환","점수","근거 유형"],["Disease","Score","Evidence types"]),list.map(x=>[link("https://platform.opentargets.org/disease/"+x.disease.id,x.disease.name),`<span class="bar-s"><i style="width:${Math.round(score(x)*60)}px"></i>${num(score(x))}</span>`,esc(x.datatypeScores.map(d=>DT[d.id]||d.id).join(", "))]));
}
const TABS=[
  [L("약물화","Tractability"),"profile",d=>{
    const t=d.target,yes=(t.tractability||[]).filter(x=>x.value);
    const mods=Object.keys(MOD).filter(m=>yes.some(x=>x.modality===m));
    const pr=(t.prioritisation&&t.prioritisation.items)||[];
    return (mods.length?mods.map(m=>`<div class="mod"><b>${MOD[m]}</b>${yes.filter(x=>x.modality===m).map(x=>`<span class="yes">${esc(x.label)}</span>`).join("")}</div>`).join(""):none(L("충족하는 약물화 근거 항목이 없습니다","No tractability criteria are met")))
      +((t.functionDescriptions||[]).length?`<h3>${L("기능","Function")} (UniProt)</h3>${t.functionDescriptions.map(x=>`<div class="st">${esc(x)}</div>`).join("")}`:"")
      +(pr.length?`<details><summary>${L("Open Targets 우선순위 지표(원값)","Open Targets prioritisation factors (raw)")}</summary>${table(L(["지표","값"],["Factor","Value"]),pr.map(x=>[esc(x.key),esc(x.value)]))}</details>`:"");
  }],
  [L("약물","Drugs"),"drugs",d=>{
    const x=d.target.drugAndClinicalCandidates;
    if(!x||!x.rows.length)return none();
    return `<div class="sub" style="margin-bottom:8px">${L(`${x.count}건${x.count>x.rows.length?` 중 ${x.rows.length}건 표시`:""}. 승인 여부와 단계는 FDA 라벨과 ClinicalTrials.gov로 다시 확인하십시오.`,`${x.count} entries${x.count>x.rows.length?`, ${x.rows.length} shown`:""}. Check approval and phase against FDA labels and ClinicalTrials.gov.`)}</div>`
      +table(L(["약물","유형","최고 단계"],["Drug","Type","Highest phase"]),x.rows.map(r=>[r.drug?link("https://platform.opentargets.org/drug/"+r.drug.id,r.drug.name):"미확인",esc(r.drug&&r.drug.drugType||"미확인"),esc(STAGE[r.maxClinicalStage]||r.maxClinicalStage)]));
  }],
  [L("연관 질환","Diseases"),"diseases",d=>{
    const x=d.target.associatedDiseases;
    if(!x||!x.rows.length)return none();
    return `<div class="sub" style="margin-bottom:8px">${L(`${x.count}건 중 점수 상위 ${Math.min(30,x.rows.length)}건`,`Top ${Math.min(30,x.rows.length)} by score of ${x.count}`)}</div>${diseaseTable(x.rows.slice(0,30),r=>r.score)}${scoreNote}`;
  }],
  [L("안전성","Safety"),"profile",d=>{
    const s=d.target.safetyLiabilities||[];
    if(!s.length)return none(L("자료 없음. 안전성 문제가 없다는 뜻이 아닙니다","No data. This does not mean there is no safety concern"));
    return table(L(["이벤트","자료원","조절 방향","문헌"],["Event","Source","Direction","Literature"]),s.map(x=>[esc(x.event),esc(x.datasource),esc((x.effects||[]).map(e=>e.direction).join(", ")),x.literature&&/^\d+$/.test(x.literature)?link("https://pubmed.ncbi.nlm.nih.gov/"+x.literature+"/","PMID "+x.literature):esc(x.literature||"")]));
  }],
  [L("유전학","Genetics"),"diseases",(d,p)=>{
    const x=d.target.associatedDiseases,score=r=>(r.datatypeScores.find(t=>t.id==="genetic_association")||{}).score;
    const g=((x&&x.rows)||[]).filter(r=>score(r)!=null).sort((a,b)=>score(b)-score(a)).slice(0,20);
    const c=(p&&p.target.geneticConstraint)||[];
    return `<h3 style="margin-top:0">${L("유전적 제약","Genetic constraint")} (gnomAD)</h3>${!p?none(L("불러오지 못했습니다","Could not load")):c.length?table(L(["변이 유형","o/e","신뢰구간"],["Variant type","o/e","Confidence interval"]),c.map(v=>[esc(CON[v.constraintType]||v.constraintType),num(v.oe),v.oeLower!=null?`${num(v.oeLower)}~${num(v.oeUpper)}`:L("자료 없음","No data")])):none()}
      <h3>${L("유전 연관 질환","Genetically associated diseases")}</h3><div class="sub" style="margin-bottom:8px">${L(`전체 점수 상위 ${(x&&x.rows.length)||0}개 질환 중 유전 연관 근거가 있는 것을 점수순으로 보입니다.`,`Diseases with genetic association evidence among the top ${(x&&x.rows.length)||0} by overall score, ordered by genetic score.`)}</div>${g.length?diseaseTable(g,score)+scoreNote:none()}`;
  }]
];
function panel(root,id,onProfile){
  const got={},err={};let at=0;
  root.innerHTML=`<div class="ot-tabs" role="tablist" aria-label="${L("Open Targets 항목","Open Targets sections")}">${TABS.map((t,i)=>`<button type="button" role="tab" id="ot-t${i}" aria-controls="ot-p" data-i="${i}">${t[0]}</button>`).join("")}</div><div id="ot-p" role="tabpanel"></div>`;
  const body=root.querySelector("#ot-p"),tabs=[...root.querySelectorAll("[role=tab]")];
  function draw(){
    tabs.forEach((b,i)=>{b.setAttribute("aria-selected",i===at);b.tabIndex=i===at?0:-1});
    body.setAttribute("aria-labelledby","ot-t"+at);
    const [,name,render]=TABS[at];
    if(err[name]){body.innerHTML=`<div class="warn" role="alert">${L("Open Targets 자료를 불러오지 못했습니다. 연결 상태를 확인하십시오.","Could not load Open Targets data. Check your connection.")}</div><button type="button" class="btn">${L("다시 시도","Retry")}</button>`;body.querySelector("button").onclick=()=>{fetchOne(name);draw()};return}
    if(!got[name]){body.innerHTML=`<div class="muted" role="status">${L("불러오는 중","Loading")}</div>`;return}
    body.innerHTML=got[name].target?render(got[name],got.profile):none(L("Open Targets에 해당 타깃 자료가 없습니다","Open Targets has no data for this target"));
  }
  function fetchOne(name){
    delete err[name];
    gql(name,id).then(d=>{got[name]=d;if(name==="profile"&&onProfile)onProfile(d)}).catch(()=>{err[name]=true}).then(()=>{if(body.isConnected)draw()});
  }
  tabs.forEach((b,i)=>{b.onclick=()=>{at=i;draw()};b.onkeydown=e=>{const n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];if(n===undefined)return;e.preventDefault();at=(n+tabs.length)%tabs.length;draw();tabs[at].focus()}});
  draw();Object.keys(Q).forEach(fetchOne);
}
const relText=d=>`Open Targets ${d.meta.dataVersion.year}.${d.meta.dataVersion.month} ${L("실시간 조회","live query")}`;

// 조회 타깃 상세. 색인 정보는 조회가 실패해도 남는다.
async function view(app,id,alive){
  app.innerHTML=`<div class="wrap muted" role="status">${L("불러오는 중","Loading")}</div>`;
  await load();if(!alive())return;
  const r=byId.get(id),sym=r?r.s:id;
  document.title=sym+" - Target KB";
  app.innerHTML=`<div class="wrap otv" style="padding-top:8px"><a class="back" href="#/">${ICON.back}${L("목록","List")}</a>
  <div class="top"><h1 tabindex="-1">${esc(sym)}</h1><span class="muted" id="ot-nm">${esc(r?r.n:"")}</span>${QB}${link(SITE+id,L("Open Targets 원문","Open Targets page"))}${LANGBTN()}</div>
  <div class="sub">${r&&r.al.length?`${L("별칭","Aliases")} ${esc(r.al.join(", "))}. `:""}${esc(id)}${r?`, ${esc(r.b)}`:""}</div>
  ${r&&r.kb?`<div class="st"><a href="#/t/${esc(encodeURIComponent(r.s))}">${L("정리 완료 페이지 보기","View curated page")}</a></div>`:""}
  <h3>${L("경로","Pathways")}</h3>${PW.block()}<h3>${L("단백질 상호작용 (PPI)","Protein interactions (PPI)")}</h3>${PPI.block()}<h3>Open Targets</h3>
  <div class="sub" id="ot-rel" style="margin-top:8px">${L("정리와 검토를 거치지 않은 원자료입니다.","Raw data that has not been curated or reviewed.")}</div><div id="ot"></div></div>`;
  app.querySelector("h1").focus({preventScroll:true});window.scrollTo(0,0);
  PW.live(app.querySelector(".pw"),id);
  PPI.attach(app.querySelector(".ppi"),id,r?r.s:"",[...kb]);
  panel(app.querySelector("#ot"),id,d=>{
    if(!alive())return;
    app.querySelector("#ot-rel").textContent=`${relText(d)}. ${L("정리와 검토를 거치지 않은 원자료입니다.","Raw data that has not been curated or reviewed.")}`;
    if(!r&&d.target){app.querySelector("h1").textContent=d.target.approvedSymbol;app.querySelector("#ot-nm").textContent=d.target.approvedName}
  });
}
// 정리 완료 타깃 페이지에 붙이는 실시간 자료. 펼칠 때만 조회한다.
function attach(el,id){
  if(!el||!id)return;
  el.addEventListener("toggle",()=>{
    if(!el.open||el.dataset.done)return;el.dataset.done="1";
    panel(el.querySelector(".ot-in"),id,d=>{el.querySelector(".ot-rel").textContent=`${relText(d)}. ${L("아래 정리 내용과 기준일이 다를 수 있습니다.","Its date may differ from the curated content below.")}`});
  });
}

// ---- 질환 기점: 질환을 정하면 연관 타깃 순위표를 실시간으로 받아온다 ----
Q.dsearch=`query($id:String!){search(queryString:$id,entityNames:["disease"],page:{index:0,size:10}){hits{id name description}}}`;
Q.dis=`query($id:String!){meta{dataVersion{year month}} disease(efoId:$id){id name therapeuticAreas{name} associatedTargets(page:{index:0,size:100}){count rows{score datatypeScores{id score} target{id approvedSymbol approvedName tractability{modality value}}}}}}`;
Q.dcand=`query($id:String!){disease(efoId:$id){drugAndClinicalCandidates(page:{index:0,size:400}){count rows{maxClinicalStage drug{mechanismsOfAction{rows{targets{id}}}}}}}}`;
const ORDER=["APPROVAL","PHASE_4","PREAPPROVAL","PHASE_3","PHASE_2_3","PHASE_2","PHASE_1_2","PHASE_1","EARLY_PHASE_1","IND","PRECLINICAL"];
const grp=k=>k==null?"none":["APPROVAL","PHASE_4"].includes(k)?"appr":["PREAPPROVAL","PHASE_3","PHASE_2_3"].includes(k)?"p3":"early";
const DGRP=L({appr:"승인",p3:"3상 이상",early:"2상 이하",none:"약물 없음"},{appr:"Approved",p3:"Phase 3 or later",early:"Phase 2 or earlier",none:"No drug"});
const EVT=["genetic_association","somatic_mutation","literature","clinical","affected_pathway","animal_model","rna_expression"];
const dhead=()=>`<header class="bar"><div class="in"><a class="back" href="#/">${ICON.back}<span class="only-d">${L("목록","List")}</span></a><h1 class="logo">Target KB</h1><span class="grow" style="flex:1"></span>${LANGBTN()}</div></header>`;
function diseaseSearch(app){
  document.title=L("질환으로 찾기","Find targets by disease")+" - Target KB";
  app.innerHTML=`<div class="dz-home">${dhead()}<div class="wrap" style="padding-top:20px;max-width:808px"><h2>${L("질환으로 타깃 찾기","Find targets by disease")}</h2>
  <p class="sub">${L("질환을 고르면 Open Targets 연관 점수 상위 타깃을 실시간으로 보여 줍니다.","Pick a disease to see its top associated targets from Open Targets, queried live.")}</p>
  <div class="ac-w" style="position:relative;max-width:520px"><input type="search" id="dq" placeholder="${L("질환명 (영어)","Disease name")}" aria-label="${L("질환 검색","Search diseases")}" autocomplete="off"><div class="ac" id="dac" hidden></div></div></div></div>`;
  const input=app.querySelector("#dq"),box=app.querySelector("#dac");let tm,seq=0;
  input.addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(async()=>{
    const q=input.value.trim(),my=++seq;if(q.length<2){box.hidden=true;return}
    box.hidden=false;box.innerHTML=`<div class="ac-n" role="status">${L("검색 중","Searching")}</div>`;
    try{const d=await gql("dsearch",q);if(my!==seq)return;const h=d.search.hits;
      box.innerHTML=h.length?`<div role="listbox">${h.map(x=>`<a role="option" href="#/d/${esc(x.id)}"><b style="min-width:0">${esc(x.name)}</b></a>`).join("")}</div>`:`<div class="ac-n">${L("일치하는 질환이 없습니다","No matching disease")}</div>`;
    }catch(e){if(my===seq)box.innerHTML=`<div class="ac-n" role="alert">${L("Open Targets 자료를 불러오지 못했습니다","Could not load Open Targets data")}</div>`}
  },250)});
  input.focus({preventScroll:true});
}
async function disease(app,id,alive){
  if(!id)return diseaseSearch(app);
  app.innerHTML=`<div>${dhead()}<div class="wrap muted" role="status" style="padding-top:20px">${L("불러오는 중","Loading")}</div></div>`;
  let d,c=null;
  try{[d,c]=await Promise.all([gql("dis",id),gql("dcand",id).catch(()=>null)])}catch(e){
    if(!alive())return;
    app.innerHTML=`<div>${dhead()}<div class="wrap" style="max-width:808px;padding-top:20px"><div class="warn" role="alert">${L("Open Targets 자료를 불러오지 못했습니다. 연결 상태를 확인하십시오.","Could not load Open Targets data. Check your connection.")}</div><a class="btn" href="#/d">${L("질환 다시 고르기","Choose another disease")}</a></div></div>`;return;
  }
  if(!alive())return;
  const ds=d.disease;
  if(!ds){app.innerHTML=`<div>${dhead()}<div class="wrap" style="max-width:808px;padding-top:20px">${none(L("해당 질환 자료가 없습니다","No data for this disease"))}<a class="btn" href="#/d">${L("질환 다시 고르기","Choose another disease")}</a></div></div>`;return}
  document.title=ds.name+" - Target KB";
  const best=new Map();
  if(c&&c.disease)c.disease.drugAndClinicalCandidates.rows.forEach(r=>{const ts=new Set();((r.drug&&r.drug.mechanismsOfAction&&r.drug.mechanismsOfAction.rows)||[]).forEach(m=>m.targets.forEach(t=>ts.add(t.id)));ts.forEach(t=>{const o=best.get(t);if(o==null||ORDER.indexOf(r.maxClinicalStage)<ORDER.indexOf(o))best.set(t,r.maxClinicalStage)})});
  const haveDrugs=!!c&&!!c.disease;
  const rows=ds.associatedTargets.rows.map((r,i)=>({i:i+1,id:r.target.id,s:r.target.approvedSymbol,n:r.target.approvedName,score:r.score,dt:Object.fromEntries(r.datatypeScores.map(x=>[x.id,x.score])),mod:new Set(r.target.tractability.filter(x=>x.value).map(x=>x.modality)),stage:best.get(r.target.id),g:grp(best.get(r.target.id)),kb:kb.has(r.target.approvedSymbol)}));
  const F={ev:new Set(),mod:new Set(),g:new Set(),kb:false};
  const chip=(k,v,t)=>`<button type="button" class="chip" data-k="${k}" data-v="${v}" aria-pressed="false">${t}</button>`;
  app.innerHTML=`<div class="dz">${dhead()}<div class="wrap" style="padding-top:16px"><div class="dz-top"><h1 tabindex="-1">${esc(ds.name)}</h1>${link("https://platform.opentargets.org/disease/"+ds.id,L("Open Targets 원문","Open Targets page"))}</div>
  <div class="sub">${esc(ds.id)}${ds.therapeuticAreas.length?", "+esc(ds.therapeuticAreas.map(x=>x.name).join(", ")):""}. ${relText(d)}. ${L("정리와 검토를 거치지 않은 원자료입니다.","Raw data that has not been curated or reviewed.")}</div>
  <div class="warn" role="note">${L("Open Targets 연관 점수는 근거의 양과 강도를 모은 값이며 임상 성공확률이 아닙니다.","Open Targets association scores aggregate the amount and strength of evidence. They are not probabilities of clinical success.")}</div>
  <div class="dz-grid"><details class="dz-f" id="dzf"><summary>${L("필터","Filters")} <span id="dzn" class="muted"></span></summary><div class="dz-fb">
  <div class="fg"><span class="l">${L("근거 유형 (모두 충족)","Evidence type (all must apply)")}</span><div class="o">${EVT.map(k=>chip("ev",k,DT[k])).join("")}</div></div>
  <div class="fg"><span class="l">${L("약물화 모달리티 (하나라도 충족)","Tractability modality (any)")}</span><div class="o">${Object.keys(MOD).map(k=>chip("mod",k,MOD[k])).join("")}</div></div>
  ${haveDrugs?`<div class="fg"><span class="l">${L("이 질환 약물의 최고 단계","Highest stage of drugs for this disease")}</span><div class="o">${["appr","p3","early","none"].map(k=>chip("g",k,DGRP[k])).join("")}</div></div>`:""}
  <div class="fg"><span class="l">${L("정리 여부","Curation")}</span><div class="o">${chip("kb","1",L("정리 완료만","Curated only"))}</div></div>
  <button type="button" class="btn" id="dzr">${L("필터 지우기","Clear filters")}</button></div></details>
  <div><div class="sub" id="dzc" role="status"></div><div id="dzt"></div></div></div></div></div>`;
  app.querySelector("h1").focus({preventScroll:true});window.scrollTo(0,0);
  const f=app.querySelector("#dzf");if(matchMedia("(min-width:900px)").matches)f.open=true;
  function paint(){
    const list=rows.filter(r=>[...F.ev].every(k=>r.dt[k]>0)&&(!F.mod.size||[...F.mod].some(m=>r.mod.has(m)))&&(!F.g.size||F.g.has(r.g))&&(!F.kb||r.kb));
    const n=F.ev.size+F.mod.size+F.g.size+(F.kb?1:0);app.querySelector("#dzn").textContent=n?`(${n})`:"";
    app.querySelector("#dzc").textContent=L(`연관 타깃 ${ds.associatedTargets.count.toLocaleString()}개 중 점수 상위 ${rows.length}개에서 ${list.length}개 표시. 필터는 이 ${rows.length}개 안에서만 적용됩니다.`,`Showing ${list.length} of the top ${rows.length} by score, out of ${ds.associatedTargets.count.toLocaleString()} associated targets. Filters apply within these ${rows.length} only.`)+(haveDrugs?"":" "+L("약물 단계는 불러오지 못했습니다.","Drug stages could not be loaded."));
    app.querySelector("#dzt").innerHTML=list.length?table(L(["#","타깃","연관 점수","근거 유형","이 질환 약물","구분"],["#","Target","Score","Evidence types","Drugs for this disease",""]),list.map(r=>[String(r.i),`<a href="${r.kb?"#/t/"+encodeURIComponent(r.s):"#/o/"+r.id}"><b>${esc(r.s)}</b></a><div class="sub">${esc(r.n)}</div>`,`<span class="bar-s"><i style="width:${Math.round(r.score*60)}px"></i>${num(r.score)}</span>`,`<span class="sub">${esc(EVT.filter(k=>r.dt[k]>0).map(k=>DT[k]).join(", "))}</span>`,haveDrugs?esc(r.stage?STAGE[r.stage]||r.stage:DGRP.none):L("미확인","Unverified"),r.kb?OKB:QB])):none(L("조건에 맞는 타깃이 없습니다","No target matches"));
  }
  app.querySelectorAll(".dz-fb .chip").forEach(b=>b.onclick=()=>{
    const k=b.dataset.k,v=b.dataset.v;
    if(k==="kb")F.kb=!F.kb;else{const s=F[k];s.has(v)?s.delete(v):s.add(v)}
    b.setAttribute("aria-pressed",k==="kb"?F.kb:F[k].has(v));paint();
  });
  app.querySelector("#dzr").onclick=()=>{F.ev.clear();F.mod.clear();F.g.clear();F.kb=false;app.querySelectorAll(".dz-fb .chip").forEach(b=>b.setAttribute("aria-pressed","false"));paint()};
  paint();
}
const idOfSymbol=async s=>{if(!await load())return null;const m=rows.filter(r=>r.s===s);return (m.find(r=>r.coding)||m[0]||{}).id||null};
return {setKb,load,combo,view,disease,attach,kbAlias,idOfSymbol,OKB};
})();
