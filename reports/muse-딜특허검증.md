# 딜과 특허 원문 검증 보고서

## 결론

우선 검증 대상 딜 11건과 특허 16건을 1차 원문과 공개 특허 DB로 확인해 JSON에 반영했습니다. 원문으로 확인한 항목만 certainty를 confirmed로 바꾸었고, 합산액은 자체 계산으로 표시했으며, 회사 전체 인수와 패키지 거래와 조건부 대가는 타깃 단독 가치가 아님을 명시했습니다. 검사 결과는 오류 0개, 경고 0개입니다.

## 딜 검증 결과

| 타깃 | 거래 | 원문 확인 내용 | 반영 |
|---|---|---|---|
| SCN10A | AbbVie와 Haisco | 선급 3,000만 달러, 마일스톤 최대 7억 1,500만 달러. BioSpace 제목의 7억 1,500만은 총액이 아니라 마일스톤 상한. HSK55718과 HSK51155 2종 패키지, 중국 본토와 홍콩과 마카오 제외 | 총액 최대 7억 4,500만 달러는 자체 계산으로 표기, confirmed |
| SSTR2 | Vertex와 Crinetics | 주당 현금 85달러, 지분가치 약 100억 달러, 취득 현금 차감 후 약 88억 달러(원문은 기업가치로 명명하지 않음), 2026-09-01 완료 | 회사 전체 인수 표시, confirmed |
| SSTR2 | Telix와 ITM | 선급 16억 5,000만 달러(현금과 부채 없는 기준, 대부분 주식과 순부채 인수와 롤오버), 조건부 대가 최대 7억 달러(규제 2억 5,000만, 상업 4억 5,000만). CVR 증권이 아닌 계약상 조건부 대가 | 최대 23억 5,000만 달러는 자체 계산, confirmed |
| ERBB3 | Alphamab와 Pathos AI | 선급 1억 2,500만 달러, 별도 워런트 6,250만 달러, 중국 본토와 홍콩과 마카오와 대만 제외. HKEX 공시는 총 대가 최대 20억 9,300만, Pathos AI 보도자료는 마일스톤 최대 20억 9,300만으로 상충 | 두 읽기를 병기하고 총액 확정 금지, unverified 유지 |
| ERBB3 | Daiichi Sankyo와 Merck | 체결 시 40억, 연속 지급 15억, 환불 가능 선급 10억, 매출 마일스톤 자산당 최대 55억, 3종 합계 원문 명시 최대 220억 달러 | patritumab deruxtecan 몫은 자체 계산으로 표기, 이익 균등 분담이라 로열티형과 직접 비교 금지, confirmed |
| FCGRT | Kaigene과 Celltrion | KG006만 FcRn 저해제로 원문 명시, KG002 표적 미공개. 선급 800만, 마일스톤 최대 7억 3,600만(근시일 1,100만 포함) | 합산 7억 4,400만은 자체 계산, confirmed |
| APP | SciNeuro와 Novartis | 선급 1억 6,500만, 마일스톤 최대 15억, 연구 지원금과 로열티 제외 | 합산 16억 6,500만은 자체 계산, confirmed. 종결 여부 미확인 |
| APP | Alnylam과 Regeneron | 선급 4억, 지분 매입 4억(주당 90달러), 초기 임상 마일스톤 최대 2억. SEC 8-K 첨부 보도자료 원문에 APP 명칭 없음 | 플랫폼 협력 금액을 APP 가치로 읽지 않도록 표시, confirmed |
| IL4R | Sanofi와 Regeneron | 장기 지속형 항체 4종(IL-13, IL-4xIL-13 이중특이, IL-4, IL-4Rα) 묶음, IL-4Rα 포함 확정. 선급 10억, 추가 마일스톤 최대 70억, 로열티 아닌 비용과 이익 50대 50 분담 | 합산 최대 80억은 자체 계산, confirmed |
| KCNQ2 | Biohaven과 SK바이오팜 | 총 7억 9,500만 달러는 Exhibit 99.1 보도자료 직접 명시, 8-K 본문에는 구성 요소만. Biohaven 몫 최대 5억 5,000만, Knopp 승계 의무 최대 2억 4,500만 구분 | confirmed |
| APOC3 | Sobi와 Ribo | 선급 1억, 확정 옵션 6개 프로그램 총 가치 27억, 추가 4개 포함 약 44억 모두 Sobi 보도자료 원문 명시. SR122는 APOC3와 PCSK9 siRNA 병용으로 명시 | confirmed |

## 특허 검증 결과

Google Patents, EPO, WIPO PatentScope로 조회했습니다. 만료일은 Google Patents 표기 기준이며 법적 결론이 아닙니다. 일부는 대표 패밀리 특허로 표기했습니다.

| 타깃 | 자산 | 특허 | 만료일 표기 |
|---|---|---|---|
| PCSK9 | alirocumab 계열 | US8062640B2 | 2029-12-15 |
| PCSK9 | inclisiran 패밀리 | CA2892160C | 조정 만료 2035-12-05 |
| PCSK9 | evolocumab 제형 특허(물질 특허 아님) | EP2844285B1 | 미확인 |
| IL4R | dupilumab 계열 | US7608693B2 | 조정 만료 2031-03-28 |
| FCGRT | efgartigimod | US11505585B2 | 2036-02-08 |
| FCGRT | nipocalimab | US10676526B2 | 2036-07-26 |
| APP | lecanemab | US9573994B2 | 2035-07-08 |
| APP | donanemab | US8961972B2 | 2031-08-09 |
| SSTR2 | paltusotine 계열 | EP3317278B1 | 2036-06-17 |
| APOC3 | olezarsen | US9163239B2 | 2034-05-01 |
| APOC3 | plozasiran | US10597657B2 | 2038-09-10 |
| SCN10A | suzetrigine | US11834441B2 | 2040-12-04 |
| KCNQ2 | azetukalner | US8993593B2 | 2029-02-06 |
| KCNQ2 | opakalim 물질 특허 | 미확인 | 미확인 |
| ERBB3 | patritumab deruxtecan 접합체 | JP6513128B2 | 2035-04-10 |
| MC4R | setmelanotide(권리자 Ipsen Pharma SAS) | US8039435B2 | 2032-08-21 |
| IL23R | icotrokinra | EP4090670B1 | 미확인 |

해당 11개 파일의 patents_status는 조회함으로 바꾸고, 나머지 파일은 기존 상태를 유지했습니다.

## 확인하지 못한 항목

- JSKN016 총액 해석이 HKEX 공시와 Pathos AI 보도자료에서 상충해 총액을 확정하지 않았습니다.
- SciNeuro와 Novartis 거래의 종결 여부는 미확인입니다.
- Telix와 ITM 인수 완료 공시는 확인하지 못했습니다.
- opakalim 대표 물질 특허는 찾지 못했습니다.
- evolocumab과 inclisiran의 미국 물질 특허 만료일은 미확인입니다. evolocumab은 제형 특허만 확인했습니다.
- icotrokinra 특허 만료일은 미확인입니다.

## 검사

python3 scripts/qc.py data/targets/*.json --strict 실행 결과 파일 54개, 오류 0개, 경고 0개입니다.
