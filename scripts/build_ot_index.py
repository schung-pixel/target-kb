#!/usr/bin/env python3
"""Open Targets target 데이터셋에서 검색 색인을 만든다.

사용법
    python3 scripts/build_ot_index.py                  API가 알려주는 현재 릴리스
    python3 scripts/build_ot_index.py --release 26.12  릴리스 지정
    python3 scripts/build_ot_index.py --check          새 릴리스가 있는지만 확인

출력
    data/ot/targets.json  Ensembl ID, 기호, 명칭, biotype, 기호 별칭(최대 8개)
    data/ot/version.json  릴리스 번호와 생성일

복제 범위는 설계안 12-1절(최소 복제 + 실시간 조회)로 한정한다.
약물화, 안전성, 연관, 유전학 근거는 저장소에 두지 않는다.
필요 패키지: pyarrow
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import tempfile
import time
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OT_DIR = ROOT / "data" / "ot"
# /api/v4/graphql은 2026-12-26 조회에서 이전 릴리스(26.09)를 돌려주어 쓰지 않는다.
API = "https://api.platform.opentargets.org/graphql"
FTP = "https://ftp.ebi.ac.uk/pub/databases/opentargets/platform"
COLUMNS = ["id", "approvedSymbol", "approvedName", "biotype", "symbolSynonyms", "obsoleteSymbols"]
MAX_ALIASES = 8
MIN_ROWS = 60_000  # 26.12는 78,733행. 크게 줄면 원본 이상으로 본다


def fetch(url: str, data: bytes | None = None, tries: int = 4) -> bytes:
    headers = {"User-Agent": "target-kb-index-builder"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=headers)
            with urllib.request.urlopen(req, timeout=300) as res:
                return res.read()
        except Exception as exc:  # noqa: BLE001 - 네트워크 오류는 모두 재시도
            if attempt == tries - 1:
                raise SystemExit(f"내려받기 실패: {url}: {exc}")
            time.sleep(2 ** (attempt + 1))
    raise AssertionError("unreachable")


def api_release() -> str:
    body = json.dumps({"query": "{meta{dataVersion{year month}}}"}).encode()
    version = json.loads(fetch(API, body))["data"]["meta"]["dataVersion"]
    return f"{version['year']}.{version['month']}"


def local_release() -> str | None:
    path = OT_DIR / "version.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8")).get("release")


def parquet_urls(release: str) -> list[str]:
    base = f"{FTP}/{release}/output/target/"
    names = sorted(set(re.findall(r'href="([^"?/]+\.parquet)"', fetch(base).decode())))
    if not names:
        raise SystemExit(f"parquet 파일을 찾지 못함: {base}")
    return [base + name for name in names]


def aliases_of(row: dict) -> list[str]:
    seen = {row["approvedSymbol"]}
    out: list[str] = []
    for key in ("symbolSynonyms", "obsoleteSymbols"):
        for item in row.get(key) or []:
            label = unicodedata.normalize("NFC", (item.get("label") or "").strip())
            if label and label not in seen:
                seen.add(label)
                out.append(label)
    return out[:MAX_ALIASES]


def build(release: str) -> tuple[list, list]:
    import pyarrow.parquet as pq

    rows: list[dict] = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, url in enumerate(parquet_urls(release)):
            path = Path(tmp) / f"part{i}.parquet"
            path.write_bytes(fetch(url))
            table = pq.ParquetFile(path)
            missing = [c for c in COLUMNS if c not in table.schema_arrow.names]
            if missing:
                raise SystemExit(f"원본 스키마가 바뀜. 없는 열: {', '.join(missing)}")
            rows.extend(table.read(columns=COLUMNS).to_pylist())

    if len(rows) < MIN_ROWS:
        raise SystemExit(f"행 수가 비정상적으로 적음: {len(rows)}")

    biotypes = sorted({r["biotype"] or "" for r in rows})
    code = {b: i for i, b in enumerate(biotypes)}
    out = [
        [
            r["id"],
            unicodedata.normalize("NFC", r["approvedSymbol"] or r["id"]),
            unicodedata.normalize("NFC", r["approvedName"] or ""),
            code[r["biotype"] or ""],
            aliases_of(r),
        ]
        for r in rows
    ]
    out.sort(key=lambda r: (r[1], r[0]))
    return biotypes, out


def write(release: str, biotypes: list, rows: list) -> None:
    OT_DIR.mkdir(parents=True, exist_ok=True)
    index = {
        "release": release,
        "columns": ["ensembl_id", "symbol", "name", "biotype", "aliases"],
        "biotypes": biotypes,
        "targets": rows,
    }
    (OT_DIR / "targets.json").write_text(
        json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    version = {
        "release": release,
        "generated": dt.date.today().isoformat(),
        "count": len(rows),
        "source": f"{FTP}/{release}/output/target/",
    }
    (OT_DIR / "version.json").write_text(
        json.dumps(version, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Open Targets 검색 색인 생성")
    parser.add_argument("--release", help="예: 26.12. 비우면 API의 현재 릴리스")
    parser.add_argument("--check", action="store_true", help="새 릴리스 여부만 출력")
    args = parser.parse_args()

    release = args.release or api_release()
    if not re.fullmatch(r"\d{2}\.\d{2}", release):
        raise SystemExit(f"릴리스 형식이 아님: {release!r}")
    if args.check:
        current = local_release()
        changed = current is None or release > current
        print(f"release={release}")
        print(f"changed={'true' if changed else 'false'}")
        return 0

    biotypes, rows = build(release)
    write(release, biotypes, rows)
    print(f"릴리스 {release}, 타깃 {len(rows)}개 기록: {OT_DIR.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
