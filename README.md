# target-kb

신약 타깃 지식베이스. 공개 저장소, GitHub Pages 배포, 설치형 웹앱(PWA), 조회 전용.
공개 정보만 수록한다. 저장소 내용은 누구나 열람할 수 있다.

## 구조

```
CLAUDE.md                     작업 규칙의 단일 기준
docs/grading-criteria.md      4개 축과 타당성 3개 기둥의 판정 기준
docs/schema.md                JSON 구조 설명
schema/target.schema.json     기계 검증용 JSON Schema (draft 2020-12)
data/targets/<SYMBOL>.json    타깃당 파일 1개. HGNC 유전자 기호가 기준 키
scripts/qc.py                 데이터 검사 스크립트
.claude/agents/               target-research, competitive-scan, data-qc
.claude/settings.json         로컬 CLI용 기본 모델과 권한
```

## 검사

```
python3 scripts/qc.py                              전체
python3 scripts/qc.py data/targets/CLDN18.json     파일 하나
python3 scripts/qc.py --strict                     경고도 실패로 처리
python3 scripts/qc.py --json                       기계 판독용 출력
```

`jsonschema`가 설치되어 있으면 스키마 검증까지 하고, 없으면 필수 키 검사만 한다.

```
pip install jsonschema
```

## 현재 수록 타깃

| 기호 | 아형 초점 | 검토 상태 | 등급 확정 |
|---|---|---|---|
| CLDN18 | CLDN18.2 | 초안 | 미확정 |

시범 타깃: ERBB2, EGFR, KRAS, TACSTD2, CLDN18

## 규칙 요약

- 등급 확정과 한 줄 판단은 사용자가 정한다. Claude와 에이전트는 근거와 함께 제안만 한다.
- 모든 수치와 주장에 PMID, NCT 번호, 규제기관 문서를 붙인다.
- 확인된 사실, 회사 주장, 분석 의견을 구분해 표시한다.
- 서로 다른 임상의 성적은 직접 비교가 아님을 표시한다.
- 병의 원인이 되는 질환과 치료 대상 질환을 구분한다.
- 경로 자료는 Reactome, SIGNOR, WikiPathways만 쓴다. KEGG는 쓰지 않는다.

자세한 내용은 `CLAUDE.md`를 본다.
