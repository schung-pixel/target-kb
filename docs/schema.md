# JSON 구조

타깃당 파일 1개. 경로는 `data/targets/<HGNC_SYMBOL>.json`, 파일명은 HGNC 유전자 기호와
대문자까지 일치해야 한다. 기계 검증용 스키마는 `schema/target.schema.json`에 있다.

---

## 1. 반복해 쓰는 객체

### 1-1. `statement` — 서술 하나

```json
{
  "text": "서술 내용",
  "kind": "fact",
  "certainty": "confirmed",
  "source_ids": ["S1"],
  "note": "보충 설명"
}
```

| 필드 | 값 | 설명 |
|---|---|---|
| `text` | 문자열 | 필수. 확인하지 못한 항목은 `"미확인"` |
| `kind` | `fact` / `company` / `analysis` | 확인된 사실 / 회사 주장 / 분석 의견 |
| `certainty` | `confirmed` / `estimate` / `unverified` | 추정은 반드시 `estimate` |
| `source_ids` | 문자열 배열 | `kind`가 `fact` 또는 `company`면 1개 이상 필수 |
| `note` | 문자열 | 선택. 추정 산출식, 해석 한계, 지역 차이 |

### 1-2. `metric` — 수치 하나

```json
{
  "name": "무진행생존기간 중앙값",
  "value": "10.61",
  "unit": "개월",
  "ci": "95% CI 8.90-12.48",
  "arm": "zolbetuximab + mFOLFOX6",
  "population": "CLDN18.2 양성 HER2 음성 1차 치료 (n=283)",
  "trial_id": "NCT03504397",
  "comparability": "within_trial",
  "certainty": "confirmed",
  "source_ids": ["S1"]
}
```

- `comparability`는 `within_trial` 또는 `cross_trial_not_comparable` 둘 중 하나다.
  서로 다른 임상의 수치를 나란히 적을 때는 후자를 쓴다.
- `value`는 문자열로 적는다. `"미확인"`을 쓸 수 있어야 하기 때문이다.

### 1-3. `source` — 출처

```json
{
  "id": "S1",
  "type": "pmid",
  "value": "37068504",
  "title": "...",
  "url": "https://doi.org/10.1016/S0140-6736(23)00620-7",
  "accessed": "2026-12-24"
}
```

`type`은 `pmid`, `doi`, `nct`, `fda_label`, `fda_approval`, `ema`, `regulatory`,
`open_targets`, `reactome`, `signor`, `wikipathways`, `patent`, `company_release`,
`press`, `other` 중 하나다.

### 1-4. `axis_grade` — 축 등급

```json
{
  "grade": "상",
  "rationale": [ statement, ... ],
  "counter_evidence": [ statement, ... ],
  "assessed_on": "2026-12-24",
  "confirmed_by_user": false,
  "note": ""
}
```

`rationale`은 3개 이하, `counter_evidence`는 비워 두지 않는다.

### 1-5. `pillar_grade` — 타당성 기둥 등급

`axis_grade`와 같되 `grade`에 `"자료 없음"`을 쓸 수 있다.

### 1-6. `by_scope` — 범위별 등급 (v1.1)

`axis_grade`와 `pillar_grade`에 선택 항목 `by_scope[]`를 둔다. 변이, 모달리티, 적응증에 따라 등급이 갈릴 때 쓴다.

```json
{ "scope_type": "variant|modality|indication", "scope": "설명", "variant_ids": ["V1"],
  "grade": "상|중|하|자료 없음", "basis": [statement, ...], "representative": true, "note": "" }
```

- `by_scope`를 쓰면 검증 수준을 제외한 축은 `representative: true`인 항목이 정확히 하나여야 하고, 그 등급이 노드 `grade`와 같아야 한다. 판단이 갈리면 낮은 쪽을 대표로 둔다.
- 검증 수준 축은 대표 범위 대신 `grade_range {highest:{grade,scope}, lowest:{grade,scope}}`를 쓴다. `by_scope`가 있으면 필수이고, `자료 없음`을 제외한 `by_scope` 등급의 최고와 최저와 일치해야 하며 노드 `grade`는 그 범위 안에 있어야 한다. 다른 축과 기둥에서는 선택 항목이다.
- `scope_type`이 `variant`이면 `variant_ids`가 필요하다.
- `basis`는 1~3개이며 서술 객체다.

### 1-7. `variants[]` — 변이 목록 (v1.1, 최상위 필수)

`id`(`V1`, `V2`...), `name`, `category`(변이, 증폭 또는 과발현, 발현 수준 구간, 융합, 결실, 전체(구분 없음), 기타), `description`(statement), 선택 `prevalence`, `biomarker`, `modalities`, 필수 `source_ids`, `note`.
변이 구분이 없는 타깃은 `전체(구분 없음)` 변이 하나를 둔다. 정의되지 않은 `variant_ids`는 검사 오류, 참조되지 않는 변이는 경고다.
`variant_ids`는 metric, 질환·적응증 항목, programs, modality_fit, biomarker_criteria, toxicity_items에 붙인다.

### 1-8. v1.1 그 밖의 변경

- `schema_version`은 `"1.1"`.
- metric: `comparability`에 `single_arm` 추가. 값이 `미확인`이면 `source_ids` 면제. 선택 `numerator`, `denominator`, `effect_measure`, `comparator`, `variant_ids`.
- 적응증 `stage`: 승인, 승인 철회, 임상, 전임상, 미확인. 선택 `regions`.
- `fda_label_effective`: 문자열 또는 약물별 날짜 객체.
- `druggability.safety.toxicity_items[]`: `event, rate, drug, attribution(on_target|payload|linker|off_target|unresolved), basis, variant_ids`.
- programs: `highest_phase`에 `2/3상` 추가, 선택 `approved_regions`, `variant_ids`.
- `value_and_return.patents_status {status: 조회함|미조회|접근 불가, note}` 필수.
- private_developers `listing`(상장, 비상장, 미확인). deals `deal_type`, `value_total`, `date_precision`.
- edges `evidence_level`에 `수준 없음`, 선택 `interaction_type`, `score`, `direction_conflict`.
- failures, standard_of_care, exchange_qa, key_papers에 선택 `source_ids`.

---

## 2. 최상위 구조

```
schema_version          "1.0"
target                  유전자 식별자와 아형 초점
review                  검토 상태, 최종 검토일, 등급 확정 여부
data_versions           각 자료원의 버전과 조회일
sources                 출처 목록. 본문은 id로만 참조한다
summary                 1. 요약
target_understanding    2. 타깃 이해
validity                3. 타깃의 타당성
druggability            4. 약으로 만들 수 있는가
competition             5. 이길 수 있는가
value_and_return        6. 가치와 회수
reference               7. 참고
```

### 2-1. `target`

```
hgnc_symbol      기준 키. 파일명과 일치
hgnc_id          "HGNC:2039"
approved_name    승인된 유전자 이름
aliases          별칭 배열. 기준 키로 쓰지 않는다
isoform_focus    이 문서가 다루는 아형. 없으면 "해당 없음"
isoforms         아형 목록과 각각의 발현 조직, 구분 근거
ensembl_gene_id  "ENSG00000066405"
uniprot          UniProt 번호 배열
locus            염색체 위치
protein_family   소속 계열
```

### 2-2. `review`

```
status                   "초안" 또는 "검토 완료"
last_reviewed            YYYY-MM-DD
grades_confirmed_by_user 불리언. Claude는 항상 false로 둔다
one_line_confirmed_by_user 불리언. 같다
```

### 2-3. `data_versions`

```
open_targets                "26.12"  (조회한 데이터 릴리스)
clinicaltrials_gov_accessed YYYY-MM-DD
fda_label_effective         YYYY-MM-DD
pubmed_searched             YYYY-MM-DD
pathway_db                  {"reactome": "...", "signor": "...", "wikipathways": "..."}
```

### 2-4. `summary` — 1. 요약

```
one_line_judgment   statement 하나. 사용자 확정 전까지 certainty는 "unverified"
key_risks           statement 배열
next_catalysts      [{event, expected_date, basis, source_ids, certainty}]
axes
  validation_level  axis_grade   (검증 수준)
  competition       axis_grade   (경쟁 강도)
  safety            axis_grade   (안전성. 상이 좋은 쪽)
  differentiation   axis_grade   (차별화 여지)
```

### 2-5. `target_understanding` — 2. 타깃 이해

```
identity            단백질 종류, 위치, 구조, 주요 아형, 같은 계열
physiological_role  정상 조직 기능, 결손이나 억제 시 변화
pathologic_mechanism 무엇이 달라져 병으로 이어지는지
causal_diseases     병의 원인이 되는 질환. 각 항목에 근거 수준을 붙인다
therapeutic_indications 치료 대상 질환. stage는 "승인", "임상", "전임상"
therapeutic_principle 억제, 활성화, 분해, 약물 전달 등
modulation_effects
  direct_binders      근거 강한 직접 결합 상대 (자동 수집)
  pathways            소속 경로 (자동 수집)
  mouse_phenotypes    마우스 표현형 (자동 수집)
  cell_line_dependency 세포주 의존성 (자동 수집)
  expected_by_modality 모달리티별 예상 결과 (직접 정리)
  key_downstream      핵심 하류 분자 3~5개 (직접 정리)
  pd_marker_candidates PD 마커 후보 (직접 정리)
  bypass_and_compensation 우회 경로와 보상 기전 (직접 정리)
downstream_signaling
  core_axis           핵심 축 2~3단계. 그림으로 그릴 내용
  auto_network        Reactome, SIGNOR, WikiPathways로 생성한 전체 경로망
                      edges: [{source, target, effect, evidence_level, db, context_dependent}]
  figure              정상과 병적 상태 비교 그림의 경로와 설명
```

`causal_diseases`와 `therapeutic_indications`는 뜻이 다르다. 발현만 하고 병의 원인이
아닌 암종은 `therapeutic_indications`에만 들어간다.

### 2-6. `validity` — 3. 타깃의 타당성

```
human_genetics      pillar_grade + indication_support
                    grade는 유전자와 질환의 인과만 가리킨다(2026-12-25 사용자 결정).
                    indication_support {value(지지|부분|없음|미확인), note, source_ids?}
                    치료 적응증을 지지하는 유전 근거는 여기에 적는다.
preclinical         pillar_grade
clinical_poc        pillar_grade
animal_model_limits statement 배열
cross_species       statement 배열. 교차반응성
pd_markers          statement 배열
conflicting_evidence statement 배열
open_questions      statement 배열
```

### 2-7. `druggability` — 4. 약으로 만들 수 있는가

```
modality_fit      [{modality, binding_site, resistance, assessment(statement)}]
safety
  normal_tissue_expression statement 배열
  on_target_toxicity       statement 배열
  class_toxicity           statement 배열
  therapeutic_window       statement
indication_and_selection
  prevalence              metric 배열. 발현율이나 변이 빈도
  biomarker_criteria      [{program, criterion, assay, source_ids}]
  companion_diagnostics   statement 배열
  addressable_patients    metric 배열. 추정이면 certainty를 estimate로
```

바이오마커 기준은 프로그램마다 다를 수 있다. 다르면 반드시 각각 적는다.

### 2-8. `competition` — 5. 이길 수 있는가

```
pipeline
  as_of     집계 기준일
  programs  [{drug, company, modality, highest_phase, line, indication,
              key_trials, status, source_ids}]
lead_assets   [{drug, trial_id, metrics(metric 배열), toxicity(statement 배열)}]
standard_of_care [{regimen, trial_id, metrics, source_ids}]
failures      [{program, stage_stopped, reason(statement), source_ids}]
entry_window  statement 배열. 진입 시점, 비어 있는 적응증과 모달리티
```

### 2-9. `value_and_return` — 6. 가치와 회수

```
value_inflections  [{event, why_it_matters, expected_date, source_ids}]
private_developers [{company, country, stage, funding(statement), source_ids}]
deals              [{date, licensor, licensee, asset, upfront, milestones,
                      terms_disclosed, source_ids, certainty}]
patents            [{number_or_family, holder, subject, expiry, source_ids, certainty}]
thesis_breakers    statement 배열. 가설이 깨지는 조건
calendar_12m       [{event, expected_date, source_ids, certainty}]
```

거래 금액은 공개 보도자료 기준이며 `kind`를 `company`로 둔다. 비공개 조건은
`terms_disclosed`를 `false`로 하고 금액을 추정하지 않는다.

### 2-10. `reference` — 7. 참고

```
dd_questions        실사 질문 5~7개
exchange_qa         [{question, answer_logic(statement), source_ids}]
research_tools      [{name, type, vendor_or_source, note, source_ids}]
key_papers          [{pmid, title, why, source_ids}]  5~10편
```

---

## 3. 비워 두는 방식

- 자료를 찾았으나 값이 없으면(Open Targets의 빈 결과 등) `"자료 없음"`
- 찾지 못했거나 확인하지 못했으면 `"미확인"`
- 해당 사항이 없으면 `"해당 없음"`

빈 문자열이나 `null`은 쓰지 않는다. 검사에서 걸러진다.

## 4. 영어 본문 (`data/en/<기호>.json`)

화면의 기본 언어는 영어이고 한국어로 전환할 수 있다. 타깃 파일은 한국어를 그대로 두고,
영어 본문은 `{ "타깃 파일의 한국어 문자열": "English" }` 형태로 따로 둔다. `data/en/index.json`에
영어 본문이 있는 기호를 적는다.

- 영어는 한국어를 번역하지 않는다. 출처를 다시 열어 확인하고 새로 쓴다. 원문 문장을 그대로 옮기지 않는다.
- 분석 의견과 조사 방법 설명처럼 영어 원문이 없는 항목은 새로 쓴다.
- 출처를 열 수 없거나 값을 다시 확인하지 못한 항목은 넣지 않는다. 화면은 한국어와
  `English pending` 표시를 보인다.
- 한국어 문자열을 고치면 그 항목의 영어는 화면에서 빠진다. 검사가 경고로 알린다.

