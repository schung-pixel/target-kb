#!/usr/bin/env python3
"""Target KB 데이터 검사.

사용법
    python3 scripts/qc.py                            전체 검사
    python3 scripts/qc.py data/targets/CLDN18.json   파일 하나만
    python3 scripts/qc.py --strict                   경고도 실패로 처리
    python3 scripts/qc.py --json                     결과를 JSON으로 출력

점검 항목
    0. v1.1: 변이 목록과 변이 참조, 범위별 등급(by_scope)의 대표 1개와 grade 일치,
       grade_range 병기와 축별 노드 규범(2026-12-25)
    1. JSON 파싱과 스키마 검증(jsonschema가 있으면 사용, 없으면 필수 키만 확인)
    2. 필수 항목 누락, 빈 문자열, null
    3. HGNC 기호 중복과 파일명 불일치
    4. 출처 누락, 정의되지 않은 출처 참조, 쓰이지 않는 출처
    5. 자모 분해 오타(NFD 한글)
    6. 가운뎃점 잔존
    7. KEGG 참조
    8. 교차 임상 비교 표시 누락
    9. 등급 값과 사용자 확정 플래그
   10. PMID, NCT, 날짜 형식
   11. 약물명과 해외 기업명의 한글 표기(경고)
   12. Open Targets 검색 색인(data/ot): 복제 범위, 형식, 행 수, 릴리스 일치, 기존 타깃과의 대조
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET_DIR = ROOT / "data" / "targets"
SCHEMA_PATH = ROOT / "schema" / "target.schema.json"
OT_DIR = ROOT / "data" / "ot"
# 설계안 12-1절: 저장소에 복제하는 Open Targets 파일과 열은 아래로 한정한다
OT_FILES = {"targets.json", "version.json"}
OT_COLUMNS = ["ensembl_id", "symbol", "name", "biotype", "aliases"]

# 가운뎃점 계열 문자
MIDDLE_DOTS = {
    "\u00b7": "MIDDLE DOT",
    "\u2027": "HYPHENATION POINT",
    "\u30fb": "KATAKANA MIDDLE DOT",
    "\u318d": "HANGUL LETTER ARAEA",
    "\u2022": "BULLET",
    "\uff65": "HALFWIDTH KATAKANA MIDDLE DOT",
}

# 자모 영역. 완성형이 아닌 낱자가 본문에 남아 있으면 자모 분해 오타로 본다.
JAMO_RANGES = [(0x1100, 0x11FF), (0xA960, 0xA97F), (0xD7B0, 0xD7FF), (0x3131, 0x318E)]

PLACEHOLDERS = {"미확인", "자료 없음", "해당 없음"}

# 한글로 적으면 안 되는 이름들. 자주 나오는 것만 둔다. 필요할 때 추가한다.
KOREAN_NAME_PATTERNS = [
    (r"졸베툭시맙|졸베투시맙", "zolbetuximab"),
    (r"아스텔라스", "Astellas"),
    (r"아스트라제네카", "AstraZeneca"),
    (r"머크", "Merck"),
    (r"로슈", "Roche"),
    (r"다이이치|다이찌", "Daiichi Sankyo"),
    (r"이노벤트", "Innovent Biologics"),
    (r"트랜센타", "Transcenta"),
    (r"펨브롤리주맙|키트루다", "pembrolizumab 또는 KEYTRUDA"),
    (r"니볼루맙|옵디보", "nivolumab 또는 OPDIVO"),
    (r"트라스투주맙", "trastuzumab"),
]


class Finding:
    __slots__ = ("level", "file", "path", "message")

    def __init__(self, level: str, file: str, path: str, message: str) -> None:
        self.level = level
        self.file = file
        self.path = path
        self.message = message

    def as_dict(self) -> dict:
        return {"level": self.level, "file": self.file, "path": self.path, "message": self.message}

    def __str__(self) -> str:
        mark = "오류" if self.level == "error" else "경고"
        where = f"{self.file}:{self.path}" if self.path else self.file
        return f"[{mark}] {where} - {self.message}"


def walk(node, path: str = "$"):
    """모든 노드를 (경로, 값)으로 순회한다."""
    yield path, node
    if isinstance(node, dict):
        for key, value in node.items():
            yield from walk(value, f"{path}.{key}")
    elif isinstance(node, list):
        for index, value in enumerate(node):
            yield from walk(value, f"{path}[{index}]")


def has_jamo(text: str) -> bool:
    for ch in text:
        code = ord(ch)
        for low, high in JAMO_RANGES:
            if low <= code <= high:
                return True
    return False


def check_schema(data: dict, filename: str, findings: list[Finding]) -> None:
    try:
        import jsonschema  # type: ignore
    except ImportError:
        findings.append(
            Finding("warn", filename, "", "jsonschema가 없어 스키마 검증을 건너뜀. pip install jsonschema")
        )
        _check_required_fallback(data, filename, findings)
        return

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    validator = jsonschema.Draft202012Validator(schema)
    for error in sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path)):
        where = "$" + "".join(
            f"[{p}]" if isinstance(p, int) else f".{p}" for p in error.absolute_path
        )
        findings.append(Finding("error", filename, where, f"스키마 위반: {error.message}"))


def _check_required_fallback(data: dict, filename: str, findings: list[Finding]) -> None:
    required = [
        "schema_version", "target", "review", "data_versions", "sources", "summary",
        "target_understanding", "validity", "druggability", "competition",
        "value_and_return", "reference",
    ]
    for key in required:
        if key not in data:
            findings.append(Finding("error", filename, "$", f"필수 항목 누락: {key}"))


def check_empty_values(data: dict, filename: str, findings: list[Finding]) -> None:
    for path, node in walk(data):
        if node is None:
            findings.append(Finding("error", filename, path, "null은 쓰지 않는다. 미확인, 자료 없음, 해당 없음 중 하나로 적는다"))
        elif isinstance(node, str) and node.strip() == "":
            findings.append(Finding("error", filename, path, "빈 문자열. 미확인, 자료 없음, 해당 없음 중 하나로 적는다"))


def check_identity(data: dict, filename: str, findings: list[Finding], seen: dict) -> None:
    target = data.get("target") or {}
    symbol = target.get("hgnc_symbol")
    if not symbol:
        return
    stem = Path(filename).stem
    if symbol != stem:
        findings.append(Finding("error", filename, "$.target.hgnc_symbol", f"파일명({stem})과 기호({symbol})가 다름"))
    if symbol in seen:
        findings.append(Finding("error", filename, "$.target.hgnc_symbol", f"기호 중복. {seen[symbol]}에도 있음"))
    else:
        seen[symbol] = filename
    for alias in target.get("aliases", []):
        if alias == symbol:
            findings.append(Finding("warn", filename, "$.target.aliases", f"별칭에 기준 키와 같은 값({alias})이 있음"))


def collect_source_ids(data: dict) -> set[str]:
    return {s.get("id") for s in data.get("sources", []) if isinstance(s, dict)}


def check_sources(data: dict, filename: str, findings: list[Finding]) -> None:
    defined = collect_source_ids(data)
    used: set[str] = set()

    for path, node in walk(data):
        if not isinstance(node, dict):
            continue
        if path.startswith("$.sources"):
            continue
        ids = node.get("source_ids")
        if isinstance(ids, list):
            for sid in ids:
                used.add(sid)
                if sid not in defined:
                    findings.append(Finding("error", filename, f"{path}.source_ids", f"정의되지 않은 출처 참조: {sid}"))
        # 출처 누락
        if "kind" in node and node.get("kind") in {"fact", "company"}:
            if not node.get("source_ids"):
                findings.append(Finding("error", filename, path, f"{node.get('kind')} 서술에 출처가 없음"))
        if "comparability" in node and not node.get("source_ids") and node.get("value") != "미확인":
            findings.append(Finding("error", filename, path, "수치에 출처가 없음"))

    for sid in sorted(defined - used):
        findings.append(Finding("warn", filename, "$.sources", f"쓰이지 않는 출처: {sid}"))

    for index, source in enumerate(data.get("sources", [])):
        if not isinstance(source, dict):
            continue
        stype, value = source.get("type"), str(source.get("value", ""))
        where = f"$.sources[{index}]"
        if stype == "pmid" and not re.fullmatch(r"[0-9]{1,9}", value):
            findings.append(Finding("error", filename, where, f"PMID 형식 오류: {value}"))
        if stype == "nct" and not re.fullmatch(r"NCT[0-9]{8}", value):
            findings.append(Finding("error", filename, where, f"NCT 번호 형식 오류: {value}"))
        accessed = source.get("accessed")
        if accessed and not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", accessed):
            findings.append(Finding("error", filename, where, f"날짜 형식 오류: {accessed}"))


def check_text_hygiene(data: dict, filename: str, findings: list[Finding]) -> None:
    for path, node in walk(data):
        if not isinstance(node, str):
            continue
        for ch, name in MIDDLE_DOTS.items():
            if ch in node:
                findings.append(Finding("error", filename, path, f"가운뎃점 계열 문자 잔존({name}). 쉼표로 바꾼다"))
                break
        if has_jamo(node):
            findings.append(Finding("error", filename, path, "자모 분해 문자 발견. NFC로 정규화한다"))
        if node != unicodedata.normalize("NFC", node):
            findings.append(Finding("error", filename, path, "NFC 정규화가 되어 있지 않음"))
        if re.search(r"KEGG", node, re.IGNORECASE):
            findings.append(Finding("error", filename, path, "KEGG 참조는 라이선스 문제로 금지"))
        for pattern, better in KOREAN_NAME_PATTERNS:
            if re.search(pattern, node):
                findings.append(Finding("warn", filename, path, f"약물명과 해외 기업명은 영어로 적는다: {better}"))
                break


def check_comparability(data: dict, filename: str, findings: list[Finding]) -> None:
    """한 묶음 안에 서로 다른 임상의 수치가 within_trial로 섞여 있는지 본다."""
    for path, node in walk(data):
        if not isinstance(node, list) or not node:
            continue
        metrics = [m for m in node if isinstance(m, dict) and "comparability" in m]
        if len(metrics) < 2:
            continue
        trials = {m.get("trial_id") for m in metrics if m.get("trial_id")}
        if len(trials) > 1:
            for index, metric in enumerate(metrics):
                if metric.get("comparability") == "within_trial":
                    findings.append(
                        Finding(
                            "error", filename, f"{path}[{index}]",
                            f"서로 다른 임상({', '.join(sorted(t for t in trials if t))})의 수치가 한 묶음에 있는데 within_trial로 표시됨",
                        )
                    )


def check_grades(data: dict, filename: str, findings: list[Finding]) -> None:
    axes = ((data.get("summary") or {}).get("axes")) or {}
    for name, axis in axes.items():
        if not isinstance(axis, dict):
            continue
        if axis.get("confirmed_by_user") is True and not data.get("review", {}).get("grades_confirmed_by_user"):
            findings.append(
                Finding("error", filename, f"$.summary.axes.{name}", "축 등급은 확정인데 review.grades_confirmed_by_user가 false")
            )
        if not axis.get("counter_evidence"):
            findings.append(Finding("error", filename, f"$.summary.axes.{name}.counter_evidence", "상충 근거를 비워 두지 않는다"))

    review = data.get("review") or {}
    if review.get("status") == "검토 완료":
        if not review.get("grades_confirmed_by_user") or not review.get("one_line_confirmed_by_user"):
            findings.append(Finding("error", filename, "$.review", "검토 완료 상태인데 사용자 확정 플래그가 false"))
    else:
        one_line = (data.get("summary") or {}).get("one_line_judgment") or {}
        if one_line.get("certainty") == "confirmed" and not review.get("one_line_confirmed_by_user"):
            findings.append(
                Finding("warn", filename, "$.summary.one_line_judgment", "사용자 확정 전의 한 줄 판단은 certainty를 unverified로 둔다")
            )


def check_disease_separation(data: dict, filename: str, findings: list[Finding]) -> None:
    tu = data.get("target_understanding") or {}
    causal = {d.get("name") for d in tu.get("causal_diseases", []) if isinstance(d, dict)}
    therapeutic = {d.get("name") for d in tu.get("therapeutic_indications", []) if isinstance(d, dict)}
    overlap = {n for n in (causal & therapeutic) if n}
    for name in sorted(overlap):
        findings.append(
            Finding("warn", filename, "$.target_understanding", f"'{name}'이(가) 원인 질환과 치료 대상 질환 양쪽에 있음. 구분이 맞는지 확인한다")
        )


def check_pathway_db(data: dict, filename: str, findings: list[Finding]) -> None:
    network = (((data.get("target_understanding") or {}).get("downstream_signaling")) or {}).get("auto_network") or {}
    for index, edge in enumerate(network.get("edges", [])):
        if not isinstance(edge, dict):
            continue
        if edge.get("db") not in {"reactome", "signor", "wikipathways"}:
            findings.append(
                Finding("error", filename, f"$.target_understanding.downstream_signaling.auto_network.edges[{index}].db",
                        f"허용되지 않은 경로 DB: {edge.get('db')}")
            )


def check_variants(data: dict, filename: str, findings: list[Finding]) -> None:
    """v1.1. 변이 목록과 참조, 범위별 등급."""
    variants = data.get("variants") or []
    ids = [v.get("id") for v in variants if isinstance(v, dict)]
    dup = {i for i in ids if ids.count(i) > 1}
    for i in sorted(dup):
        findings.append(Finding("error", filename, "$.variants", f"변이 id 중복: {i}"))
    defined = set(ids)
    used: set[str] = set()
    for path, node in walk(data):
        if isinstance(node, dict) and isinstance(node.get("variant_ids"), list):
            for vid in node["variant_ids"]:
                used.add(vid)
                if vid not in defined:
                    findings.append(Finding("error", filename, f"{path}.variant_ids", f"정의되지 않은 변이 참조: {vid}"))
    for vid in sorted(defined - used):
        findings.append(Finding("warn", filename, "$.variants", f"어디서도 참조되지 않는 변이: {vid}"))

    grade_nodes = []
    for name, axis in (((data.get("summary") or {}).get("axes")) or {}).items():
        grade_nodes.append((f"$.summary.axes.{name}", axis))
    for name in ("human_genetics", "preclinical", "clinical_poc"):
        if isinstance((data.get("validity") or {}).get(name), dict):
            grade_nodes.append((f"$.validity.{name}", data["validity"][name]))
    rank = {"하": 0, "중": 1, "상": 2}
    high_axes = ("validation_level", "competition", "preclinical", "clinical_poc")
    for path, node in grade_nodes:
        scopes = node.get("by_scope")
        if not scopes:
            continue
        graded = [s for s in scopes if s.get("grade") in rank]
        gr = node.get("grade_range")
        if graded:
            if not gr:
                findings.append(Finding("error", filename, f"{path}", "by_scope가 있으면 grade_range(최고와 최저 범위)가 필요함"))
            else:
                hi = max(rank[s["grade"]] for s in graded)
                lo = min(rank[s["grade"]] for s in graded)
                if rank.get(gr.get("highest", {}).get("grade")) != hi or rank.get(gr.get("lowest", {}).get("grade")) != lo:
                    findings.append(Finding("error", filename, f"{path}.grade_range", "grade_range가 by_scope의 최고, 최저 등급과 다름(자료 없음은 제외)"))
        reps = [s for s in scopes if s.get("representative") is True]
        if len(reps) != 1:
            findings.append(Finding("error", filename, f"{path}.by_scope", f"representative가 정확히 1개여야 함(현재 {len(reps)}개)"))
        elif reps[0].get("grade") != node.get("grade"):
            findings.append(Finding("error", filename, f"{path}.by_scope",
                                    f"대표 범위 등급({reps[0].get('grade')})과 grade({node.get('grade')})가 다름"))
        elif graded and gr and not path.endswith("human_genetics"):
            # 인간 유전학 기둥의 grade는 유전자와 질환의 인과이며(2026-12-25 사용자 결정) 적응증 지지는
            # indication_support에 따로 적는다. 인과 기준 등급이 범위의 최고와 다를 수 있어 규범 검사에서 제외한다.
            # 2026-12-25 사용자 결정: 축별 규범. 가설 입증을 묻는 축은 가장 앞선 범위,
            # 위험을 묻는 축은 가장 낮은 범위(경쟁 강도는 가장 치열한 범위)를 노드에 둔다.
            axis = path.rsplit(".", 1)[-1]
            want = gr["highest"]["grade"] if axis in high_axes else gr["lowest"]["grade"]
            if node.get("grade") in rank and node["grade"] != want and not str(node.get("note", "")).startswith("노드 등급은 범위 중"):
                findings.append(Finding("error", filename, f"{path}.grade",
                                        f"축별 규범과 다름(기대 {want}, 현재 {node['grade']}). 예외는 note 첫 문장에 근거를 적을 것"))
        for s in scopes:
            if s.get("scope_type") == "variant" and not s.get("variant_ids"):
                findings.append(Finding("error", filename, f"{path}.by_scope", f"variant 범위인데 variant_ids가 없음: {s.get('scope')}"))


def check_ot_index(findings: list[Finding]) -> None:
    def err(file: str, path: str, message: str) -> None:
        findings.append(Finding("error", file, path, message))

    if not OT_DIR.exists():
        err("data/ot", "", "색인이 없음. scripts/build_ot_index.py를 실행할 것")
        return
    extra = sorted(p.name for p in OT_DIR.iterdir() if p.name not in OT_FILES)
    if extra:
        err("data/ot", "", f"복제 범위(설계안 12-1절) 밖의 파일: {', '.join(extra)}")

    loaded = {}
    for name in sorted(OT_FILES):
        try:
            text = (OT_DIR / name).read_text(encoding="utf-8")
            loaded[name] = json.loads(text)
        except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
            err(f"data/ot/{name}", "", f"읽을 수 없음: {exc}")
            continue
        if unicodedata.normalize("NFC", text) != text:
            err(f"data/ot/{name}", "", "NFC가 아닌 문자열이 있음")
    if len(loaded) != len(OT_FILES):
        return

    index, version = loaded["targets.json"], loaded["version.json"]
    name = "data/ot/targets.json"
    if index.get("columns") != OT_COLUMNS:
        err(name, "$.columns", "열 구성이 다름. 복제 범위를 넓히지 말 것")
        return
    if index.get("release") != version.get("release"):
        err(name, "$.release", "version.json의 릴리스와 다름")
    rows = index.get("targets", [])
    if len(rows) != version.get("count") or len(rows) < 60_000:
        err(name, "$.targets", f"행 수 이상: {len(rows)}")
    biotypes = index.get("biotypes", [])
    by_id = {}
    for i, row in enumerate(rows):
        if not (isinstance(row, list) and len(row) == len(OT_COLUMNS)
                and re.fullmatch(r"ENSG\d{11}", str(row[0])) and row[1]
                and isinstance(row[3], int) and 0 <= row[3] < len(biotypes)
                and isinstance(row[4], list) and len(row[4]) <= 8):
            err(name, f"$.targets[{i}]", "행 형식이 맞지 않음")
            return
        by_id[row[0]] = row[1]
    if len(by_id) != len(rows):
        err(name, "$.targets", "Ensembl ID 중복")

    for path in sorted(TARGET_DIR.glob("*.json")):
        try:
            target = json.loads(path.read_text(encoding="utf-8"))["target"]
            gene_id, symbol = target.get("ensembl_gene_id"), target["hgnc_symbol"]
        except (OSError, ValueError, KeyError, TypeError):
            continue  # 파일 자체의 오류는 앞의 검사가 보고한다
        if by_id.get(gene_id) != symbol:
            findings.append(Finding("warn", display_name(path), "$.target.ensembl_gene_id",
                                    f"검색 색인과 불일치: {gene_id} = {by_id.get(gene_id)}, 파일 기호 {symbol}"))


def check_en_text(findings: list[Finding]) -> None:
    """영어 본문(data/en). 키는 타깃 파일의 한국어 원문, 값은 영어다."""
    en_dir = ROOT / "data" / "en"
    if not en_dir.exists():
        return
    try:
        symbols = json.loads((en_dir / "index.json").read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        findings.append(Finding("error", "data/en/index.json", "", f"읽을 수 없음: {exc}"))
        return
    files = sorted(p.stem for p in en_dir.glob("*.json") if p.name != "index.json")
    if sorted(symbols) != files:
        findings.append(Finding("error", "data/en/index.json", "$", "목록이 파일과 다름"))
    for symbol in files:
        name = f"data/en/{symbol}.json"
        try:
            text = json.loads((en_dir / f"{symbol}.json").read_text(encoding="utf-8"))
            target = json.loads((TARGET_DIR / f"{symbol}.json").read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            findings.append(Finding("error", name, "", f"읽을 수 없음: {exc}"))
            continue
        source = {node for _, node in walk(target) if isinstance(node, str)}
        for key, value in text.items():
            if not isinstance(value, str) or not value.strip():
                findings.append(Finding("error", name, key[:40], "영어 값이 비어 있음"))
            elif re.search("[\u00b7\u30fb]", value):
                findings.append(Finding("error", name, key[:40], "가운뎃점이 있음"))
            elif re.search("[\uac00-\ud7a3]", value):
                findings.append(Finding("error", name, key[:40], "영어 값에 한글이 있음"))
            if key not in source:
                findings.append(Finding("warn", name, key[:40], "원문이 바뀌어 화면에 쓰이지 않음. 영어를 다시 확인할 것"))


def display_name(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def check_file(path: Path, findings: list[Finding], seen: dict) -> None:
    name = display_name(path)
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        findings.append(Finding("error", name, "", f"UTF-8로 읽을 수 없음: {exc}"))
        return
    try:
        data = json.loads(text)
    except json.JSONDecodeError as exc:
        findings.append(Finding("error", name, "", f"JSON 파싱 실패: {exc}"))
        return
    if not isinstance(data, dict):
        findings.append(Finding("error", name, "$", "최상위는 객체여야 함"))
        return

    check_schema(data, name, findings)
    check_empty_values(data, name, findings)
    check_identity(data, name, findings, seen)
    check_sources(data, name, findings)
    check_text_hygiene(data, name, findings)
    check_comparability(data, name, findings)
    check_grades(data, name, findings)
    check_disease_separation(data, name, findings)
    check_pathway_db(data, name, findings)
    check_variants(data, name, findings)


def main() -> int:
    parser = argparse.ArgumentParser(description="Target KB 데이터 검사")
    parser.add_argument("files", nargs="*", help="검사할 JSON 파일. 비우면 data/targets 전체")
    parser.add_argument("--strict", action="store_true", help="경고도 실패로 처리")
    parser.add_argument("--json", action="store_true", help="결과를 JSON으로 출력")
    args = parser.parse_args()

    if args.files:
        paths = [Path(f).resolve() for f in args.files]
    else:
        paths = sorted(TARGET_DIR.glob("*.json"))

    if not paths:
        print("검사할 파일이 없습니다.", file=sys.stderr)
        return 1

    findings: list[Finding] = []
    seen: dict = {}
    for path in paths:
        if not path.exists():
            findings.append(Finding("error", str(path), "", "파일이 없음"))
            continue
        check_file(path, findings, seen)
    if not args.files:
        check_ot_index(findings)
        check_en_text(findings)

    errors = [f for f in findings if f.level == "error"]
    warnings = [f for f in findings if f.level == "warn"]

    if args.json:
        print(json.dumps({
            "files": [display_name(p) for p in paths],
            "error_count": len(errors),
            "warn_count": len(warnings),
            "findings": [f.as_dict() for f in findings],
        }, ensure_ascii=False, indent=2))
    else:
        for finding in findings:
            print(finding)
        print()
        print(f"파일 {len(paths)}개, 오류 {len(errors)}개, 경고 {len(warnings)}개")

    if errors:
        return 1
    if warnings and args.strict:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
