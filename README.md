# target-kb

신약 타깃 지식베이스. 공개 저장소, GitHub Pages 배포, 설치형 웹앱(PWA), 조회 전용.
공개 정보만 수록한다. 저장소 내용은 누구나 열람할 수 있다.

## 구조

```
index.html, ot.js, sw.js       조회 전용 웹앱(PWA). ot.js는 전 타깃 검색과 실시간 조회
CLAUDE.md                     작업 규칙의 단일 기준
docs/grading-criteria.md      4개 축과 타당성 3개 기둥의 판정 기준
docs/schema.md                JSON 구조 설명
schema/target.schema.json     기계 검증용 JSON Schema (draft 2020-12)
fonts/                        화면 글꼴 Pretendard(SIL OFL 1.1, fonts/LICENSE.txt)
data/targets/<SYMBOL>.json    타깃당 파일 1개. HGNC 유전자 기호가 기준 키
data/ot/                      Open Targets 전 타깃 검색 색인(자동 생성, 손으로 고치지 않음)
scripts/build_ot_index.py     검색 색인 생성(pyarrow 필요)
.github/workflows/            새 릴리스 감지 후 색인 갱신 PR
DATA-LICENSE.md               외부 자료의 출처와 이용조건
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

## 검색 색인 갱신

```
pip install pyarrow
python3 scripts/build_ot_index.py            API의 현재 릴리스로 다시 생성
python3 scripts/build_ot_index.py --check    새 릴리스 여부만 확인
```

매주 월요일 워크플로가 새 릴리스를 확인해 PR을 엽니다. main에는 직접 푸시하지 않습니다.
처음 한 번 Settings > Actions > General에서 "Allow GitHub Actions to create and approve
pull requests"를 켜야 합니다.

## 현재 수록 타깃

94개(스키마 v1.1). 전체 목록과 등급 제안은 앱 홈의 한 줄 목록에서 본다. 타깃 파일은 `data/targets/<SYMBOL>.json`, 목록 요약은 `data/index.json`이다.
CLDN18의 4개 축 등급만 사용자가 확정했고, 나머지 등급과 모든 한 줄 판단은 제안이며 초안 상태다.

## 앱

저장소 루트의 `index.html`이 조회 전용 웹앱이다. 빌드 없이 정적 파일만 쓰며, GitHub Pages를 저장소 루트에서 배포하도록 설정하면 열린다.
로컬 확인은 `python3 -m http.server`로 한다. `robots.txt`와 `noindex` 메타를 넣었으나 접근 제한은 아니다.

## 규칙 요약

- 등급 확정과 한 줄 판단은 사용자가 정한다. Claude와 에이전트는 근거와 함께 제안만 한다.
- 모든 수치와 주장에 PMID, NCT 번호, 규제기관 문서를 붙인다.
- 확인된 사실, 회사 주장, 분석 의견을 구분해 표시한다.
- 서로 다른 임상의 성적은 직접 비교가 아님을 표시한다.
- 병의 원인이 되는 질환과 치료 대상 질환을 구분한다.
- 경로 자료는 Reactome, SIGNOR, WikiPathways만 쓴다. KEGG는 쓰지 않는다.

자세한 내용은 `CLAUDE.md`를 본다.
