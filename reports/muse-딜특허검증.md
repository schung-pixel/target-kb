# 딜과 특허 원문 검증 (2026-12-25)

## 결론

- 우선 검증 대상 거래를 회사 보도자료 원문(또는 그 게재본)으로 대조해 10건을 `confirmed`로 바꿨습니다. KCNQ2는 기존 `confirmed`를 유지하고 합산액에 "자체 계산" 표시를 더했습니다.
- 19개 타깃에 FDA Orange Book 등재 특허 53건(약물 단위 항목)을 기록했습니다.
- 생물의약품 특허 8건(alirocumab, evolocumab, dupilumab, efgartigimod, nipocalimab, lecanemab, donanemab, patritumab deruxtecan)은 별도 검토(PR 4)의 Google Patents 조회값을 옮겼습니다. 재확인하지 않아 `unverified`입니다.
- icotrokinra(IL23R, IL23A)는 Orange Book에서 추가 조회했습니다.
- 등급과 `confirmed_by_user` 값은 바꾸지 않았습니다. 전체 파일 strict 검사는 오류 0, 경고 0입니다.

## 1. 후보 파일이나 기존 기재와 원문의 불일치

| 거래 | 기존 기재 | 원문 |
|---|---|---|
| Haisco, AbbVie | 총액 7.45억과 7.15억 상충 | 선급 0.30억 달러, 마일스톤 최대 7.15억 달러. 7.45억은 둘의 합(자체 계산)이라 상충이 아님 |
| Haisco, AbbVie | NaV1.8 급성통증 자산 2종 | "multiple compounds", 전임상에서 1상. 화합물명과 표적 기재 없음. 발표일 2026-04-13 |
| Telix, ITM | 최대 23.5억 달러의 구성 미확인 | 선급 16.5억 달러, 조건부 대가 최대 7억 달러(승인 2.5억, 매출 4.5억). 합산 23.5억은 자체 계산 |
| Vertex, Crinetics | 약 100억 달러(2차) | 주당 85달러, 지분가치 약 100억 달러, 현금 차감 약 88억 달러 |
| Kaigene, Celltrion | 표적 FcRn 여부 미확인 | KG006은 FcRn 저해제, KG002는 이중 작용 항체. 7.36억 달러는 마일스톤 총액 |
| Alphamab, Pathos | 선급 1.25억, 마일스톤 20.93억(2차) | 선급과 지역 일치. 총액은 HKEX 공시 문구와 상충한다는 별도 검토(PR 4)가 있어 `unverified` 유지(HKEX 미열람) |
| Daiichi Sankyo, Merck | HER3-DXd 몫 미기재 | 선급 15억(7.5억은 12개월 후)과 추가 5억, 매출 마일스톤 최대 55억 달러 |
| Sobi, Ribo | 27억 달러(후보 파일) | 6개 프로그램 27억, 10개 기준 약 44억 달러. 일치 |
| Regeneron, Sanofi | 10억, 추가 70억(2차). IL13 파일은 미확인 | 원문 일치. IL13 파일에도 반영 |

SciNeuro와 Novartis(1.65억, 최대 15억 달러), Alnylam과 Regeneron(선급 4억, 지분 4억, 마일스톤 2억 달러, 2019년)은 기존 금액과 일치했습니다.

회사 전체 인수(Vertex, Telix)와 패키지 거래는 타깃 단독 가치가 아니라고 각 항목 `note`에 적었습니다.

## 2. 특허 (FDA Orange Book, 2026-12-25 조회)

| 타깃 | 성분과 만료 범위 |
|---|---|
| APOC3 | olezarsen(TRYNGOLZA) 2034-05-01, plozasiran(REDEMPLO) 2037-03-07 ~ 2038-09-10 |
| BTK | ibrutinib(IMBRUVICA) 2026-12-28 ~ 2033-10-30, acalabrutinib(CALQUENCE) 2032-07-11 ~ 2036-07-01, zanubrutinib(BRUKINSA) 2034-04-22 ~ 2037-08-15, pirtobrutinib(JAYPIRCA) 2036-12-16, remibrutinib(RHAPSIDO) 2034-11-13 ~ 2043-12-09, rilzabrutinib(WAYRILZ) 2033-03-01 ~ 2041-02-20 |
| CTSC | brensocatib(BRINSUPRI) 2035-01-21 ~ 2035-03-12 |
| EGFR | osimertinib(TAGRISSO) 2032-07-25 ~ 2032-08-08, lazertinib(LAZCLUZE) 2035-10-13 ~ 2038-04-18, sunvozertinib(ZEGFROVY) 2039-01-28 |
| ERBB2 | tucatinib(TUKYSA) 2034-04-17, zongertinib(HERNEXEOS) 2041-07-21, sevabertinib(HYRNUO) 2035-10-10 ~ 2043-11-14 |
| FOLH1 | lutetium Lu 177 vipivotide tetraxetan(PLUVICTO) 2028-08-15 ~ 2036-03-23, piflufolastat(PYLARIFY, PYLARIFY TRUVU) 2027-11-07 ~ 2037-06-09, flotufolastat(POSLUMA) 2038-08-23 ~ 2038-11-22 |
| GIPR | tirzepatide(MOUNJARO, MOUNJARO KWIKPEN, ZEPBOUND, ZEPBOUND KWIKPEN) 2036-05-13 ~ 2039-06-14 |
| GLP1R | semaglutide(OZEMPIC, WEGOVY, WEGOVY FLEXTOUCH, WEGOVY HD) 2031-12-05 ~ 2034-05-02, liraglutide(SAXENDA, VICTOZA) 2037-01-09 ~ 2037-07-09, tirzepatide(MOUNJARO, MOUNJARO KWIKPEN, ZEPBOUND, ZEPBOUND KWIKPEN) 2036-05-13 ~ 2039-06-14, orforglipron(FOUNDAYO) 2037-09-26 |
| HCRTR2 | oveporexton(ORZEYFUL) 2040-01-30, suvorexant(BELSOMRA) 2029-11-20, lemborexant(DAYVIGO) 2031-09-20, daridorexant(QUVIVIQ) 2033-06-03 ~ 2034-12-02 |
| KIT | ripretinib(QINLOCK) 2030-07-27 ~ 2034-05-15, avapritinib(AYVAKIT) 2034-10-15 ~ 2040-04-10, midostaurin(RYDAPT) 2028-10-09 ~ 2030-12-02 |
| KLKB1 | berotralstat(ORLADEYO) 2035-03-09 ~ 2039-11-01, sebetralstat(EKTERLY) 2035-11-26 ~ 2037-12-25, donidalorsen(DAWNZERA) 2034-05-01 ~ 2035-05-01 |
| KRAS | sotorasib(LUMAKRAS) 2038-05-21 ~ 2040-05-20, adagrasib(KRAZATI) 2037-05-17 ~ 2041-09-10, daraxonrasib(RASONQUE) 2041-09-15 ~ 2042-01-24 |
| MC4R | setmelanotide(IMCIVREE) 2027-10-13 ~ 2038-02-16 |
| MET | capmatinib(TABRECTA) 2027-11-19 ~ 2032-11-19, tepotinib(TEPMETKO) 2028-05-30 ~ 2030-03-19 |
| PCSK9 | inclisiran(LEQVIO) 2027-05-10 ~ 2034-08-18, enlicitide(LIPFENDRA) 2040-02-04 |
| PDE4B | nerandomilast(JASCAYD) 2029-11-26 ~ 2032-08-23, ensifentrine(OHTUVAYRE) 2031-08-21, roflumilast(ZORYVE) 2037-06-07 ~ 2042-08-19, apremilast(OTEZLA, OTEZLA XR) 2028-02-16 |
| PIK3CA | alpelisib(PIQRAY, VIJOICE) 2029-09-10 ~ 2033-04-29, inavolisib(ITOVEBI) 2030-09-27 ~ 2038-04-26, gedatolisib(REVTORPYK) 2029-05-22 ~ 2029-12-17 |
| SCN10A | suzetrigine(JOURNAVX) 2040-12-04 |
| SSTR2 | paltusotine(PALSONIFY) 2037-07-12 ~ 2039-01-16, octreotide(BYNFEZIA PEN, MYCAPSSA) 2029-09-17 ~ 2041-12-29, pasireotide(SIGNIFOR LAR KIT) 2028-05-23, lutetium Lu 177 dotatate(LUTATHERA) 2038-07-25 ~ 2039-01-25 |

- 원료물질(DS) 표시 특허를 우선 적었고, 없으면 제품 또는 용도 특허를 적었습니다. DS 표시는 물질특허와 같은 뜻이 아닙니다.
- 보유자는 NDA 보유자이며 특허권자는 확인하지 않았습니다.
- 청구항, 특허기간 연장, 소송과 제네릭 진입 합의는 확인하지 않았습니다. 자유실시 분석이 아닙니다.

## 3. PR 4와의 대조

- suzetrigine(2040-12-04), olezarsen(US 9163239, 2034-05-01), plozasiran(US 10597657, 2038-09-10), setmelanotide(US 8039435, 2032-08-21)는 PR 4의 Google Patents 값과 Orange Book 등재 특허가 일치합니다.
- evolocumab의 EP2844285B1은 제형 특허이며 물질특허가 아닙니다.
- PR 4의 비생물의약품 항목(paltusotine EP3317278B1, azetukalner US8993593B2, icotrokinra EP4090670B1, inclisiran CA2892160C)은 옮기지 않았습니다.

## 4. 확인하지 못한 항목

- 위 8건 외 생물의약품과 미승인 후보의 특허, 옮긴 8건의 원문 재확인: Google Patents, USPTO, WIPO, EPO, Purple Book 접근이 네트워크 설정에서 차단되었고 Amass 특허 검색은 2027-01-22까지 한도가 소진되었습니다.
- SK바이오팜 공시 원문(DART)은 열람하지 않았습니다.
- SciNeuro와 Novartis 거래의 종결 여부, Vertex의 Crinetics 인수 완료일.
- 우선 대상이 아닌 거래(Zai Lab, HanAll, Momenta, BioNTech, SystImmune, Partner Therapeutics 등)는 `unverified`로 남아 있습니다.
- `data/index.json`은 등급 요약이라 바꾸지 않았습니다.
