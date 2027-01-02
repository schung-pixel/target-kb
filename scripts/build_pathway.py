#!/usr/bin/env python3
"""경로 모식도용 노드 위치표(data/pathway/nodes.json)를 만든다.

타깃 파일의 auto_network 간선에 나오는 이름마다 [세포 내 위치, 유형]을 적는다.
위치: e 세포외, m 세포막, c 세포질, n 핵. 유형: g 단백질, d 약물, s 소분자, p 과정 또는 경로.
위치는 UniProt 'Subcellular location'을 따른다. 첫 항목이 막이면 m, 아니고 Secreted가 있으면 e,
그 밖에는 첫 항목을 본다(일부는 OVERRIDE로 고친다). 찾지 못하면 세포질로 둔다.
사용법: python3 scripts/build_pathway.py
"""
import glob, json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRUG = re.compile(r"(mab|nib|cept|strant|xifen|gabine|lisib|limab|racib|pril|sartan)\b|fulvestrant|tamoxifen|SB 505124|R406|pramlintide|clozapine|peridone|peridol|olanzapine|sertindole|ziprasidone|lurasidone|전구약물|저해제", re.I)
SMALL = re.compile(r"^(serotonin|sodium\(1\+\)|calcium\(2\+\)|cGMP|cAMP|cADPR|NAD\+|ADP-ribose|nicotinamide|potassium\(1\+\)|17beta-estradiol|11-deoxycorticosterone.*|corticosterone.*|18-hydroxy.*|알도스테론.*)$")
PROC = re.compile(r"신호|경로|생성|분해|활성|증식|전사|수송|소진|탈과립|발생|억제|발현|증폭|R-HSA|Proliferation|Metastasis|Glycolysis|Cascade|cascade|signaling|Signaling|degranulation|presentation|interactions|formation|transport|Regulation|biosynthesis|degradation|fibril|Activation|activation|Cleavage|cleavage|입자|킬로미크론")
GENE = re.compile(r"^[A-Z][A-Z0-9-]{1,11}(?![A-Za-z0-9-])")

# UniProt 첫 항목이 교과서 그림의 통상 위치와 다른 경우만 고친다.
OVERRIDE = {"MAPT": "c", "NLRP3": "c", "PTEN": "c", "SNCA": "c", "YBX1": "c", "VEGFA": "e", "EGF": "e", "HGF": "e", "NRG1": "e", "NRG2": "e", "WAS": "c", "NF1": "c", "BRAF": "c", "GRB2": "c", "SOCS1": "c"}


def location(symbol):
    q = urllib.parse.urlencode({"query": f"gene_exact:{symbol} AND organism_id:9606 AND reviewed:true",
                                "fields": "gene_primary,cc_subcellular_location", "size": 5})
    for attempt in range(3):
        try:
            with urllib.request.urlopen("https://rest.uniprot.org/uniprotkb/search?" + q, timeout=60) as r:
                rows = json.load(r)["results"]
            break
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3)
    if not rows:
        return None
    row = next((x for x in rows if x.get("genes", [{}])[0].get("geneName", {}).get("value") == symbol), rows[0])
    values = [loc.get("location", {}).get("value", "")
              for c in row.get("comments", []) for loc in c.get("subcellularLocations", [])]
    if not values:
        return None
    membrane = ("Cell membrane", "Cell surface", "Apical cell membrane", "Basolateral cell membrane", "Membrane", "Cell junction", "Postsynaptic cell membrane", "Synapse")
    if values[0].startswith(membrane):
        return "m"
    if "Secreted" in values:
        return "e"
    if values[0].startswith("Nucleus") and "membrane" not in values[0]:
        return "n"
    return "c"


def main():
    names = set()
    for f in glob.glob(os.path.join(ROOT, "data/targets/*.json")):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        names.add(os.path.basename(f)[:-5])
        net = (d["target_understanding"].get("downstream_signaling") or {}).get("auto_network") or {}
        for e in net.get("edges") or []:
            names.update((e["source"], e["target"]))
    cache, out = {}, {}
    for name in sorted(names):
        m = GENE.match(name)
        if name == "EGFRvIII":
            out[name] = ["m", "g"]
        elif DRUG.search(name):
            out[name] = ["e", "d"]
        elif SMALL.match(name):
            out[name] = ["c", "s"]
        elif PROC.search(name) or not m:
            out[name] = ["n" if re.search("전사|발현|transcription", name) else "c", "p"]
        else:
            sym = m.group(0)
            if sym not in cache:
                cache[sym] = location(sym)
            out[name] = [OVERRIDE.get(sym) or cache[sym] or "c", "g"]
    os.makedirs(os.path.join(ROOT, "data/pathway"), exist_ok=True)
    with open(os.path.join(ROOT, "data/pathway/nodes.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    print(len(out), "nodes;", sum(1 for v in cache.values() if v is None), "symbols without UniProt location:",
          [k for k, v in cache.items() if v is None])


if __name__ == "__main__":
    main()
