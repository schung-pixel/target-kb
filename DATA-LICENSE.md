# 자료 출처와 이용조건

이 저장소와 발행 사이트가 쓰는 외부 자료의 출처와 이용조건을 정리합니다. 확인일은 2026-12-26입니다.

## 1. Open Targets Platform

- 이용조건: 플랫폼 자료에 CC0 1.0이 표시되어 있습니다. 원천별 조건은 별도로 있습니다.
  [Licence](https://platform-docs.opentargets.org/licence)
- 인용: Buniello A, et al. Open Targets Platform: facilitating therapeutic hypotheses building
  in drug discovery. Nucleic Acids Res. 2025;53(D1):D1467.
  [원문](https://academic.oup.com/nar/article/53/D1/D1467/7917960)

## 2. 저장소에 복제하는 범위

| 파일 | 내용 | 원천과 조건 |
|---|---|---|
| `data/ot/targets.json` | 타깃의 Ensembl ID, 기호, 명칭, biotype, 기호 별칭(최대 8개) | Open Targets `target` 데이터셋. Ensembl(CC-BY 4.0), UniProt(CC-BY 4.0) 유래 항목과 HGNC, NCBI 유래 별칭 포함 |
| `data/ot/version.json` | 릴리스 번호, 생성일, 원본 주소 | |

원본에서 열을 골라내고 별칭을 최대 8개로 줄여 JSON으로 바꾸었습니다. 릴리스 번호는
`data/ot/version.json`에 있습니다.

약물화, 안전성, 우선순위, 연관 점수, 약물, 유전학 근거는 저장소에 두지 않습니다.
ChEMBL과 Human Protein Atlas(CC BY-SA 3.0) 파생 항목이 여기에 해당합니다.
복제 범위를 넓히려면 이 문서와 원천별 조건을 먼저 다시 확인해야 합니다.

## 3. 타깃 파일의 Open Targets 유래 수치

`data/targets/*.json`의 일부 서술과 수치는 Open Targets 조회 결과를 근거로 직접 정리한
것입니다. 각 항목의 `sources`와 `data_versions`에 출처와 릴리스를 적었습니다.
ChEMBL에서 유래한 약물, 약물화 정보를 다시 쓰는 경우에는 CC BY-SA 3.0의 출처 표시와
동일조건변경허락 조건을 확인하십시오.

## 4. 그 밖의 원천

각 타깃 파일의 `sources`에 PMID, NCT 번호, 규제기관 문서, 원문 링크를 적었습니다.
논문 그림과 문장은 옮기지 않고 직접 정리합니다. 경로 자료는 Reactome, SIGNOR,
WikiPathways만 쓰며 KEGG는 쓰지 않습니다.

## 5. 경로 다이어그램

| 항목 | 방식 | 조건 |
|---|---|---|
| Reactome 경로 목록, 경로도 | 화면을 열 때 reactome.org에서 실시간으로 받음. 저장소에 복제하지 않음 | 자료는 CC0, 그림은 CC BY 4.0. [License](https://reactome.org/license). 타깃 강조 테두리는 이 앱에서 덧그렸다고 표시함 |
| `data/pathway/nodes.json` | 조절 관계에 나오는 이름의 세포 내 위치(`scripts/build_pathway.py`) | UniProt, CC BY 4.0 |

## 6. 유의 사항

- Open Targets 점수는 임상 성공확률이 아닙니다.
- 자료는 조회 시점 기준이며 정확성을 보증하지 않습니다.
