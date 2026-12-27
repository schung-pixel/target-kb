"use strict";
// 화면 언어. 기본은 영어. 영어 본문은 data/en/<기호>.json에 { "한국어 원문": "English" } 형태로 둔다.
// 영어 본문은 한국어를 옮긴 것이 아니라 출처를 다시 확인해 쓴 것이다. 항목이 없으면 한국어를 보이고 표시를 단다.
const I18N=(()=>{
  let lang="en";
  try{if(localStorage.getItem("tkb-lang")==="ko")lang="ko"}catch(e){}
  const en=lang==="en";
  document.documentElement.lang=lang;
  // 등급과 구분 값. 본문이 아니라 정해진 값이라 표시할 때만 바꾼다.
  const V={"상":"High","중":"Medium","하":"Low","자료 없음":"No data","미확인":"Unverified","해당 없음":"N/A","없음":"None","지지":"Supported","부분":"Partial","승인":"Approved","임상":"Clinical","전임상":"Preclinical","확인":"Confirmed","추정":"Estimate","접근 불가":"Not accessible","미조회":"Not searched","조회함":"Searched","조회하지 않음":"Not searched","비공개":"Undisclosed","비상장":"Private","상장":"Listed","초안":"Draft","미작성":"Not written","활성화":"Activation","억제":"Inhibition","결합":"Binding","수준 없음":"No level","데이터베이스":"Database","경로 데이터베이스":"Pathway database","신호 연결 데이터베이스":"Signaling database","판독 지침":"Scoring guideline","퍼센트":"%","개월":"months","미국":"US","중국":"China","한국":"Korea","일본":"Japan","유럽":"EU","전 세계":"Worldwide","변이":"Mutation","기타":"Other"};
  let dict={},has=false;
  const own=Object.prototype.hasOwnProperty;
  function tr(s){
    if(!en||typeof s!=="string")return s;
    if(own.call(dict,s))return dict[s];
    return own.call(V,s)?V[s]:s;
  }
  function use(d){dict=d||{};has=!!d}
  const L=(ko,e)=>en?e:ko;
  // 영어 화면에서 영어 본문이 없는 한국어를 표시한다. tag가 거짓이면 언어만 표시한다.
  const HANGUL=/[\uac00-\ud7a3]/;
  function mark(root,tag){
    if(!en)return;
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
    while(w.nextNode())if(HANGUL.test(w.currentNode.data)&&!w.currentNode.parentElement.closest("[lang=ko]"))nodes.push(w.currentNode);
    const done=new Set();
    nodes.forEach(n=>{
      const p=n.parentElement;
      if(p.closest("option")){return}
      const s=document.createElement("span");s.lang="ko";n.replaceWith(s);s.appendChild(n);
      if(!tag||done.has(p))return;done.add(p);
      const t=document.createElement("span");t.className="tag u";t.textContent="English pending";s.before(t);
    });
  }
  function toggle(){
    try{localStorage.setItem("tkb-lang",en?"ko":"en")}catch(e){return}
    location.reload();
  }
  return {lang,en,tr,use,L,mark,toggle,hasDict:()=>has};
})();
const L=I18N.L;
