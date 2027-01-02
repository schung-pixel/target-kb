# PPI 화면 시안 4종. Open Targets 실자료(EGFR)로 그린다. 실행: python3 -I mk.py
import json,re,math,html,urllib.request,os,time
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),"..",".."))
E="ENSG00000146648";SYM="EGFR"
def q(db,size):
    body={"query":'{target(ensemblId:"%s"){interactions(sourceDatabase:%s,page:{index:0,size:%d}){count rows{score count targetB{id approvedSymbol} evidences{interactionTypeShortName interactionDetectionMethodShortName pubmedId}}}}}'%(E,db,size)}
    r=urllib.request.Request("https://api.platform.opentargets.org/api/v4/graphql",data=json.dumps(body).encode(),headers={"content-type":"application/json"})
    for i in range(4):
        try: return json.load(urllib.request.urlopen(r))["data"]["target"]["interactions"]
        except Exception as e:
            print("retry",db,e);time.sleep(5)
    raise SystemExit("query failed: "+db)
def agg(i):
    m={}
    for r in i["rows"]:
        t=r["targetB"]
        if not t or t["id"]==E: continue
        a=m.setdefault(t["approvedSymbol"],{"s":t["approvedSymbol"],"score":None,"ty":{},"pm":set(),"me":set()})
        if r["score"] is not None: a["score"]=max(a["score"] or 0,r["score"])
        for ev in r["evidences"]:
            k=ev["interactionTypeShortName"]
            if k: a["ty"][k]=a["ty"].get(k,0)+1
            if ev["pubmedId"]: a["pm"].add(ev["pubmedId"])
            if ev["interactionDetectionMethodShortName"]: a["me"].add(ev["interactionDetectionMethodShortName"])
    return m
raw={db:q(db,n) for db,n in [("intact",3000),("string",200),("signor",200),("reactome",3000)]}
D={k:agg(v) for k,v in raw.items()};N={k:v["count"] for k,v in raw.items()}
top=sorted(D["intact"].values(),key=lambda a:(-a["score"],-len(a["pm"]),a["s"]))
print(N,{k:len(v) for k,v in D.items()})
def kind(a):
    t=a["ty"]
    if "direct interaction" in t or any("phos" in k for k in t): return 0
    if "physical association" in t: return 1
    return 2
KIND=["직접 결합","물리적 회합","근접, 연관"]
style=re.search(r"<style[^>]*>(.*?)</style>",open(ROOT+"/index.html",encoding="utf-8").read(),re.S).group(1)
X="""
body{background:var(--page)}.m0{width:390px;padding:16px}
.seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:var(--seg);border-radius:var(--r);padding:3px;margin:8px 0}
.seg b{display:block;text-align:center;font-size:12px;padding:6px 0;border-radius:8px;color:var(--mut);line-height:1.35}
.seg b.on{background:var(--surface);color:var(--ink);box-shadow:var(--sh-s)}.seg small{display:block;font-weight:500;font-size:11px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--card);padding:2px 12px}
.r{display:grid;grid-template-columns:84px 74px 1fr 14px;gap:8px;align-items:center;min-height:48px;border-bottom:1px solid var(--line);font-size:13px}
.r:last-child{border:0}.r b{font-size:14px}
.bar2{display:flex;align-items:center;gap:6px;font-size:12px}.bar2 i{display:block;height:6px;border-radius:3px;background:var(--acc)}
.two{line-height:1.35;font-size:12px}.two span{display:block;color:var(--mut)}
.ev{background:var(--hover);margin:0 -12px;padding:8px 12px;font-size:12px;line-height:1.7;border-bottom:1px solid var(--line)}
svg{display:block;width:100%;font-family:Pretendard,sans-serif}
.mx{width:100%;border-collapse:collapse;font-size:13px}.mx th{font-size:11px;color:var(--mut);font-weight:600;padding:8px 0;border-bottom:1px solid var(--line)}
.mx td{padding:0;height:40px;text-align:center;border-bottom:1px solid var(--line)}.mx td:first-child,.mx th:first-child{text-align:left}
.dot{display:inline-block;width:12px;height:12px;border-radius:12px;background:var(--acc)}.no{display:inline-block;width:12px;height:2px;background:var(--line2);vertical-align:middle}
.tier{background:var(--surface);border:1px solid var(--line);border-radius:var(--card);padding:10px 12px;margin:0 0 4px}
.tier h4{margin:0 0 8px}.nodes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.nd{border:1.4px solid #3b3f8f;background:#eef0fb;color:#2a2e70;border-radius:7px;text-align:center;font-size:13px;font-weight:650;padding:5px 2px;line-height:1.3}
.nd small{display:block;font-size:10px;font-weight:500}.t1 .nd{background:#fff;border-style:solid;border-color:#8a8da0;color:#3b3d4d}.t2 .nd{background:#fff;border-style:dashed;border-color:#8a8da0;color:#3b3d4d}
.hub{margin:0 auto;width:132px;text-align:center;background:#3f3fae;border:2.5px solid #1d1d6e;color:#fff;border-radius:22px;font-weight:800;font-size:16px;padding:6px}
.stem{width:2px;height:14px;background:#9aa;margin:0 auto}
"""
def page(name,body):
    h=f'<!doctype html><html lang="ko"><meta charset="utf-8"><base href="file://{ROOT}/"><style>{style}{X}</style><body><div class="m0"><h3 style="margin-top:0">단백질 상호작용 (PPI)</h3>{body}</div>'
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),name+".html"),"w",encoding="utf-8").write(h)
n=lambda k:f"{N[k]:,}"
seg=f'<div class="seg"><b class="on">IntAct<small>{n("intact")}</small></b><b>STRING<small>{n("string")}</small></b><b>SIGNOR<small>{n("signor")}</small></b><b>Reactome<small>{n("reactome")}</small></b></div>'
foot=lambda t:f'<div class="sub" style="margin-top:8px">{t}<br>출처: Open Targets Platform, 실시간 조회</div>'
uniq=f'{len(D["intact"]):,}'
# A 순위표
rows=""
for i,a in enumerate(top[:9]):
    rows+=f'<div class="r"><b>{a["s"]}</b><div class="bar2"><i style="width:{int(a["score"]*40)}px"></i>{a["score"]:.2f}</div><div class="two">{KIND[kind(a)]}<span>논문 {len(a["pm"])}편, 검출법 {len(a["me"])}종</span></div><em>›</em></div>'
    if i==0:
        p=sorted(a["pm"])[:3]
        rows+=f'<div class="ev">{", ".join(sorted(a["me"])[:4])} 등<br>PMID '+", ".join(f'<a>{x}</a>' for x in p)+f' 외 {len(a["pm"])-3}편</div>'
page("A",seg+f'<div class="sub" style="margin-bottom:6px">상대 단백질 {uniq}개, 점수순. 점수는 IntAct MI score(0에서 1)</div><div class="card">{rows}</div><div class="btn" style="width:100%;margin-top:8px">더 보기</div>'+foot("IntAct는 실험 근거 기반이며, 검출법에 따라 직접 결합이 아닐 수 있음"))
# B 방사형 네트워크
T=top[:12];W,H=358,340;cx,cy=W/2,H/2;s=f'<svg viewBox="0 0 {W} {H}">';nodes=""
for i,a in enumerate(T):
    an=-math.pi/2+2*math.pi*i/len(T);x=cx+138*math.cos(an);y=cy+140*math.sin(an);k=kind(a)
    dash=' stroke-dasharray="4 3"' if k==2 else ""
    s+=f'<path d="M{cx} {cy}L{x:.1f} {y:.1f}" stroke="{"#4f46e5" if k==0 else "#9a9ba6"}" stroke-width="{1+5*max(0,a["score"]-.6):.1f}"{dash}/>'
    sel=i==1
    nodes+=f'<rect x="{x-35:.1f}" y="{y-14:.1f}" width="70" height="28" rx="14" fill="{"#eeedfd" if sel else "#fff"}" stroke="{"#4f46e5" if sel else "#3b3f8f"}" stroke-width="{2.5 if sel else 1.3}"/><text x="{x:.1f}" y="{y+4:.1f}" text-anchor="middle" font-size="12" font-weight="650" fill="#2a2e70">{a["s"]}</text>'
s+=nodes+f'<circle cx="{cx}" cy="{cy}" r="34" fill="#3f3fae" stroke="#1d1d6e" stroke-width="2.5"/><text x="{cx}" y="{cy+5}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">{SYM}</text></svg>'
a=T[1]
info=f'<div class="card" style="padding:10px 12px;font-size:13px"><b style="font-size:15px">{a["s"]}</b> <span class="tag">{KIND[kind(a)]}</span><br>점수 {a["score"]:.2f}, 논문 {len(a["pm"])}편<br><span class="sub">{", ".join(sorted(a["me"])[:3])} 등</span></div>'
page("B",seg+f'<div class="card" style="padding:4px">{s}</div><div class="sub" style="margin:6px 0">선 굵기: 점수. 보라 실선: 직접 결합, 회색: 회합, 점선: 근접. 상위 {len(T)}개</div>{info}<div class="btn" style="width:100%;margin-top:8px">전체 {uniq}개 목록 보기</div>'+foot("노드를 누르면 근거가 아래에 표시됨"))
# C 자료원 교차표
names=set().union(*[set(d) for d in D.values()])
def nsrc(x):return sum(x in D[k] for k in D)
C=sorted(names,key=lambda x:(-nsrc(x),-(D["intact"].get(x,{}).get("score") or 0),x))
tr=""
for x in C[:11]:
    cells=""
    for k in ["intact","string","signor","reactome"]:
        a=D[k].get(x)
        if not a: cells+='<td><span class="no"></span></td>'
        elif a["score"] is not None: cells+=f'<td style="font-size:12px;font-weight:650;color:var(--acc)">{a["score"]:.2f}</td>'
        else: cells+='<td><span class="dot"></span></td>'
    tr+=f'<tr><td><b>{x}</b></td>{cells}</tr>'
four=sum(nsrc(x)==4 for x in names)
page("C",f'<div class="chip sel">2개 이상 자료원</div> <div class="chip">전체</div> <div class="chip">직접 결합만</div><div class="sub" style="margin:8px 0">4개 자료원에 모두 나오는 상대 {four}개</div><div class="card"><table class="mx"><tr><th>상대 단백질</th><th>IntAct</th><th>STRING</th><th>SIGNOR</th><th>Reactome</th></tr>{tr}</table></div><div class="btn" style="width:100%;margin-top:8px">더 보기</div>'+foot("숫자는 각 자료원 점수로 서로 비교할 수 없음. STRING은 상위 200건만 대조, 점수는 연관 신뢰도이며 물리적 결합이 아님"))
# D 모식도형: 근거 종류별 층
tiers=""
for k in range(3):
    L=[a for a in top if kind(a)==k];show=L[:9]
    tiers+=('<div class="stem"></div>')+f'<div class="tier t{k}"><h4>{KIND[k]} ({len(L)})</h4><div class="nodes">'+"".join(f'<div class="nd">{a["s"]}<small>{a["score"]:.2f}, {len(a["pm"])}편</small></div>' for a in show)+'</div>'+(f'<div class="sub" style="margin-top:6px">나머지 {len(L)-9}개 보기 ›</div>' if len(L)>9 else "")+'</div>'
only=[x for x in D["string"] if x not in D["intact"]]
tiers+=f'<div class="stem"></div><div class="tier t2"><h4>STRING 기능 연관만 (IntAct에 없음)</h4><div class="sub">상위 200건 중 {len(only)}개 보기 ›</div></div>'
page("D",f'<div class="hub">{SYM}</div>'+tiers+foot("층은 IntAct 상호작용 유형 중 가장 직접적인 것으로 나눔. 노드를 누르면 검출법과 PMID 표시"))
