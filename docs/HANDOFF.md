# HANDOFF — 현재 상태와 다음 할 일

> 작업이 끝날 때마다 갱신합니다 (규칙: [`CLAUDE.md`](../CLAUDE.md)).
> **마지막 갱신: 2026-12-22** · 기준 브랜치 `main` · 테스트 369개 통과 + 웹 화면 검사(엔진 60 · 실제 입력 26 · 화면) · **CI 통과 시 Claude가 자동 머지** (CI 6개: Ubuntu Python 3.10–3.13, Windows 3.12, web) · 도구 버전 `devdraft 0.5.0`
>
> **프로젝트 목적: 입사 포트폴리오.** 실제 회사 도입이 아니므로 회사 SOP·사내 적격성 평가는 범위 밖입니다. 우선순위는 "검토자가 처음 1분에 보고 이해하는가"입니다.

## 1. 현재 상태 — 한눈에

| 기능 | 상태 |
|---|---|
| 입력 양식 검증 (누락·잘못된 값 거부, `yes`/`no` 거부) | ✅ |
| 빈 입력 템플릿 (`templates/intake_template.yaml`) | ✅ |
| 분류 **제안** + 근거 (rules.yaml) | ✅ |
| 반복성 조회 (같은 사업장·설비·유형, 과거 근본원인 기본 숨김) | ✅ |
| 이력 CSV 점검 (`--check-history`) | ✅ |
| 일괄 처리 요약표 (`--summary`) | ✅ |
| Word 초안 (모든 쪽 "초안" 머리글, 빈칸 노란 강조, A4, 표의 행은 쪽 사이에서 안 나뉨, 제안 등급과 근거는 같은 쪽) | ✅ — Microsoft Word 16.89에서 열어 확인 (2026-11-26, CLI·웹 화면 둘 다 같은 용지, 합성 사례 3쪽·1건은 4쪽) |
| 생성 근거 기록 (입력 파일명·SHA-256·기준일·버전) | ✅ |
| 합성 이력이 실제 양식에 섞이는 것 차단 | ✅ |
| SOP 반영 예시: 합성 SOP, 공개 SOP(Duke COMM-PAS-013) | ✅ |
| 자동 테스트(CI) — PR·main마다 GitHub에서 테스트 실행 | ✅ Ubuntu 3.10–3.13 + Windows |
| 저장소 공개, 외부인이 매뉴얼대로 따라 하기 | ✅ 2026-11-27 — 로그인 없이 ZIP을 받아 새 환경에 설치, 매뉴얼의 명령으로 초안 4건 생성 확인 |
| 영문 Windows 콘솔에서 한국어 메시지 | ✅ (이전에는 오류로 종료) |
| 포트폴리오용 결과물 미리보기 — 현실적 합성 사례 4건의 초안 PDF·이미지, README 갤러리 | ✅ `sample_output/showcase/` |
| README를 포트폴리오 첫 화면으로 (설계 판단·재현해서 고친 결함·영문 요약) | ✅ |
| 튜토리얼 [`docs/TUTORIAL.md`](TUTORIAL.md) — 실제 명령·출력, 테스트로 대조 | ✅ |
| 요약표 Word 출력 (`--summary --docx`, 가로 방향) | ✅ |
| 요약표 Excel 출력 (`--summary --xlsx`, 수식 주입 방지) | ✅ (openpyxl, 사용자 승인) |
| 템플릿을 직접 채워 본 결과 (안내 문구가 사건 경위에 섞임, 발견 일시 검증 없음) | ✅ 수정 |
| 반복성 조회를 못 한 경우 "없음" 대신 "조회 안 함"으로 표시 | ✅ |
| 규칙에 없는 기준에 "예"로 답한 항목을 제안 아래에 명시 | ✅ |
| Windows `cmd`·PowerShell의 `*.yaml`, 없는 파일 | ✅ (이전에는 오류로 종료) |
| 한국어 Excel 기본 "CSV"(CP949) 이력 파일 | ✅ 경고와 함께 읽음 (사용자 결정) |
| 위험 질문 8개 — "환자 안전 영향"(CRITICAL 트리거), "규제 신고 대상"(등급과 별개, ☐ 신고 검토 항목) | ✅ (사용자 결정) |
| 입력 문장이 Markdown 기호를 포함해도 입력 그대로 표시 (`\|` 때문에 표 열이 밀리던 문제 포함) | ✅ |
| 처음 쓰는 사람용 화면: 한국어 `--help`(예시·종료 코드), 만든 파일 전부 표시, 마지막에 건수·저장 위치·다음 할 일 | ✅ |
| 한국어 Windows에서 출력을 파일로 저장할 때(cp949) 오류로 멈추던 문제 | ✅ 수정, CI에 Windows PowerShell 실행 단계 추가 |
| 빈 양식 만들기 `--new 번호` (Windows·macOS 같은 명령), 설치 안내(ZIP·Python·자주 나는 오류) | ✅ |
| 양식에 따옴표 없이 적은 숫자 모양 값(배치 0412 등)을 적힌 그대로 초안에 표시 | ✅ (이전에는 266으로 바뀌고 오류로 종료) |
| 브라우저 화면 `web/` — 여러 건 관리, 빠진 항목·제안 등급·반복 건·보고 기한, Word 내보내기, YAML 가져오기. CLI 결과와 대조 테스트 | ✅ 게시본: [Deviation 초안 데스크](https://claude.ai/artifact/VJ8bu7udsNNDWp5wUyrzbt) (링크 공개, 2026-11-30) — 실제 화면에서 Word·zip 저장 확인 (사용자, 2026-11-30) |
| 브라우저 화면을 탭 여러 개로 열고 저장을 켜도 다른 탭에서 쓴 초안이 남음 (초안별로 합침, 다른 탭의 변경이 바로 보임, 이력 파일·전체 지움·저장 끔도 따라감) | ✅ (이전에는 아무것도 고치지 않은 옛 탭을 닫기만 해도 새 탭의 초안이 지워졌음) |
| 양식의 사업장·설비가 이력과 표기만 다를 때(`chr-03` ↔ `CHR-03`, 띄어쓰기·하이픈·전각·숫자 앞 0) "없음"이라 쓰지 않고 그 이력 건을 따로 표시 (세지는 않음, 웹 화면은 이력 표기로 바꾸는 버튼) | ✅ (이전에는 반복 건 5건이 "건 없음"이 되고 제안이 MAJOR → MINOR) |
| 비운 선택 항목(`equipment_id:`)은 빈 값, 글자 칸의 `true`/`[목록]`/`{묶음}`·글자가 아닌 측정값은 거부 (CLI·화면 같은 판정) | ✅ (이전에는 CLI가 traceback으로 중단하거나 초안에 `['3.62', '3.61']`) |
| 필수 항목이 띄어쓰기·전각 공백만인 양식 거부 (화면과 같은 판정) | ✅ (이전에는 CLI가 제목·발견자가 빈 초안을 만들고 "거부 0건") |
| 같은 항목을 두 번 적은 양식·rules.yaml 거부 | ✅ (이전에는 뒤의 값이 말없이 쓰여 등급이 바뀜) |
| 브라우저 화면의 발견 일시: 적힌 대로 입력·붙여넣기, 없는 날짜·시각 거부 (CLI와 같은 판정) | ✅ (이전에는 브라우저 날짜 칸이 입력·붙여넣기를 받지 않고 Tab 7번, YAML로 가져온 2026-02-30은 초안까지 만듦) |
| 브라우저 화면의 측정값 붙여넣기: Excel·Google Sheets에서 줄바꿈(Alt+Enter)이 든 셀 | ✅ (이전에는 셀 하나가 행 둘로 갈려 실측값이 없던 행의 기준 칸에 들어감) |
| 브라우저 화면에서 커서가 간 칸이 위 머리글·아래 막대에 가리지 않음, 긴 사건 경위는 칸이 늘어남 | ✅ (이전에는 1280×860에서 Tab으로 간 발견 일시가 막대 뒤에 숨어 입력이 안 보였음, 14줄 경위는 4줄만 보임) |
| 초안 파일 이름이 같아지는 번호(대소문자만 다름 포함)의 두 번째 양식 거부, 파일 이름에 못 쓰는 글자가 든 번호 | ✅ (이전에는 macOS·Windows에서 앞 초안을 덮어씀, `/`는 traceback, `../`는 출력 폴더 밖에 씀. 화면은 직접 입력한 같은 번호를 받았음) |
| 회사 실제 SOP 반영 | — 포트폴리오라 범위 밖 (공개 SOP 예시로 방법을 보여 줌) |

## 2. 머지된 작업

| PR | 내용 |
|---|---|
| [#1](https://github.com/strawberryHunter/gmp-deviation-draft/pull/1) | 입력 검증, 빈 양식, `--summary`, rules.yaml SOP 대비 구조, 사용 가이드 |
| [#2](https://github.com/strawberryHunter/gmp-deviation-draft/pull/2) | 이력 CSV 점검, 합성 SOP 예시, `manual_checks` |
| [#3](https://github.com/strawberryHunter/gmp-deviation-draft/pull/3) | Word 초안 서식 |
| [#4](https://github.com/strawberryHunter/gmp-deviation-draft/pull/4) | 생성 근거 기록, 합성 이력 오용 방지 |
| [#5](https://github.com/strawberryHunter/gmp-deviation-draft/pull/5) | 공개 SOP(Duke) 매핑, 용어 "deviation" 통일 |
| [#6](https://github.com/strawberryHunter/gmp-deviation-draft/pull/6) | CLAUDE.md, 이 HANDOFF 문서 |
| [#7](https://github.com/strawberryHunter/gmp-deviation-draft/pull/7) | CI(Ubuntu 3.10–3.13, Windows), 영문 Windows 콘솔 오류·OS별 해시 차이 수정 |
| [#8](https://github.com/strawberryHunter/gmp-deviation-draft/pull/8) | 포트폴리오 결과물 미리보기 (현실적 합성 사례 4건 PDF·이미지) |
| [#9](https://github.com/strawberryHunter/gmp-deviation-draft/pull/9) | README 포트폴리오 첫 화면, 자동 머지 규칙 |
| [#10](https://github.com/strawberryHunter/gmp-deviation-draft/pull/10) | 튜토리얼(출력 테스트로 대조), 요약표 Word, Windows 와일드카드·없는 파일 |
| [#11](https://github.com/strawberryHunter/gmp-deviation-draft/pull/11) | 입력한 사실을 그대로 표시 (Markdown 기호 때문에 표 열이 밀리던 문제) |
| [#12](https://github.com/strawberryHunter/gmp-deviation-draft/pull/12) | 사용자 결정 반영, CP949 이력 자동 읽기 |
| [#13](https://github.com/strawberryHunter/gmp-deviation-draft/pull/13) | 위험 질문 2개 추가: 환자 안전 영향(CRITICAL), 규제 신고 대상(검토 항목) |
| [#14](https://github.com/strawberryHunter/gmp-deviation-draft/pull/14) | 요약표 Excel 출력 (수식 주입 방지) |
| [#15](https://github.com/strawberryHunter/gmp-deviation-draft/pull/15) | 템플릿 안내 문구가 사건 경위에 섞이던 문제, 발견 일시 검증 |
| [#16](https://github.com/strawberryHunter/gmp-deviation-draft/pull/16) | 반복성 조회를 못 한 경우 "없음" 대신 "조회 안 함" |
| [#17](https://github.com/strawberryHunter/gmp-deviation-draft/pull/17) | 규칙에 없는 기준에 "예"로 답한 항목을 제안 아래에 명시 |
| [#18](https://github.com/strawberryHunter/gmp-deviation-draft/pull/18) | HANDOFF 갱신 (포트폴리오 공개 준비 할 일) |
| [#19](https://github.com/strawberryHunter/gmp-deviation-draft/pull/19) | 처음 쓰는 사람 기준 화면 개선: 한국어 도움말, 만든 파일 전부 표시, 실행 끝 요약 줄 |
| [#20](https://github.com/strawberryHunter/gmp-deviation-draft/pull/20) | 한국어 Windows 출력 오류 수정, `--new`, 설치 안내, CI에 Windows PowerShell 사용자 경로 |
| [#21](https://github.com/strawberryHunter/gmp-deviation-draft/pull/21) | 화면의 파일 경로를 짧게 (현재 폴더 기준) |
| [#22](https://github.com/strawberryHunter/gmp-deviation-draft/pull/22) | 양식의 숫자 모양 값(0412, 1:30, 3.40)을 적힌 그대로 읽음 (이전에는 값이 바뀌고 오류로 중단) |
| [#23](https://github.com/strawberryHunter/gmp-deviation-draft/pull/23) | 브라우저 화면 `web/` 추가 (사이드바 리디자인, YAML 가져오기), CI에 web 작업, CLI 기준값 대조 |
| [#24](https://github.com/strawberryHunter/gmp-deviation-draft/pull/24) | 같은 항목이 두 번 있는 양식·rules.yaml 거부 (이전에는 뒤의 값을 말없이 사용) |
| [#25](https://github.com/strawberryHunter/gmp-deviation-draft/pull/25) | 웹: 더보기 메뉴 깨짐(글자가 세로로 쌓임), 완료한 초안 카드의 빨간 D+ 표시, 낮은 화면에서 메뉴 서랍 맨 아래(사용법)에 닿지 않던 문제 수정 |
| [#26](https://github.com/strawberryHunter/gmp-deviation-draft/pull/26) | 웹: 내보내기 요약표가 한 화면에 들어오게 (1280px에서 보고 기한·행별 내보내기 버튼이 잘려 있었음), 좁은 화면에서는 표를 행마다 쌓아 표시, 번호·제목 없는 초안은 "번호 미입력 / 제목 없음" |
| [#27](https://github.com/strawberryHunter/gmp-deviation-draft/pull/27) | 웹: 실제 양식에 합성 이력을 불러오면 가짜 반복 건을 보여 주지 않음 (거부는 하면서도 경고 아래에 5건과 목록, 제안 근거에 "유사 건 5건"이 그대로 나왔음) |
| [#28](https://github.com/strawberryHunter/gmp-deviation-draft/pull/28) | 웹: Markdown 초안의 굵은 글씨 표시 깨짐 2줄 수정, 초안의 분류 규칙 해시를 CLI와 같은 rules.yaml 파일 해시로 (화면 내장 규칙 = rules.yaml임을 테스트로 고정) |
| [#29](https://github.com/strawberryHunter/gmp-deviation-draft/pull/29) | 웹: Word 초안의 표 폭 지정 (macOS 훑어보기에서 표가 한 글자 폭으로 찌그러졌음), 글꼴·제목을 CLI Word와 같게 (Arial + 맑은 고딕, 검정 굵은 제목) |
| [#30](https://github.com/strawberryHunter/gmp-deviation-draft/pull/30) | 웹: 검색·필터 중에는 맨 위 카드가 목록에 있는 초안 중 가장 급한 것을 보여 줌 (전에는 검색과 무관한 초안), 결과가 없으면 카드와 중복 버튼 없음 |
| [#31](https://github.com/strawberryHunter/gmp-deviation-draft/pull/31) | 웹: 덜 채운 초안의 내보내기는 형식 메뉴 없이 바로 빠진 항목 표시 (2클릭 → 1클릭), 미리보기 패널 안에서 Tab이 뒤 화면으로 나가지 않음 |
| [#32](https://github.com/strawberryHunter/gmp-deviation-draft/pull/32) | 웹: 저장 거절·저장 불가 상황을 저장 규격의 코드별로 처리, 시험용 대역이 규격(허용 확장자 등)을 따르게, Word 표 칸 안쪽 여백 (Microsoft Word로 열어 확인) |
| [#33](https://github.com/strawberryHunter/gmp-deviation-draft/pull/33) | CLI Word 초안: 제목의 영문·숫자가 Calibri로 나오던 것을 Arial로 (Microsoft Word로 열어 확인) |
| [#34](https://github.com/strawberryHunter/gmp-deviation-draft/pull/34) | 웹: 초안을 CLI 양식(YAML)으로 내보내기 (복사, `번호.yaml.txt` 저장). 내보낸 파일을 화면과 CLI가 같은 값으로 읽는지, CLI 결과가 원본과 같은지 테스트 |
| [#35](https://github.com/strawberryHunter/gmp-deviation-draft/pull/35) | README: 화면과 CLI를 대조하다 찾은 결함 3건을 결함 표에 추가 (가짜 반복 건, Markdown 별표·규칙 해시, Word 표 폭), 브라우저 화면 스크린샷을 지금 화면으로 교체 (알림 문구가 카드를 가리지 않게 캡처) |
| [#36](https://github.com/strawberryHunter/gmp-deviation-draft/pull/36) | CLI Word 초안을 A4·여백 1인치로 (웹 화면의 Word와 같은 용지), CLI·웹 Word 표의 행이 쪽 사이에서 나뉘지 않게. 저장소 미리보기(PDF·이미지)를 Microsoft Word가 그린 것으로 교체, `scripts/make_showcase.py --word` |
| [#37](https://github.com/strawberryHunter/gmp-deviation-draft/pull/37) | 웹: 분류 규칙 고르기 (기본 규칙 · 공개 SOP 예시 Duke). 규칙 두 벌을 파일과 키 단위로, 초안의 분류·반복성 절을 CLI 출력과 줄 단위로 대조. 긴 등급 이름이 카드·필터에서 줄을 바꿈 |
| [#38](https://github.com/strawberryHunter/gmp-deviation-draft/pull/38) | 웹: 완성된 초안 전체를 Word로 한 번에 받기 (.zip, 요약표 CSV 포함). 요약표 머리글의 조회 기간이 고른 규칙을 따르게 수정. 폰에서 숫자 5개가 한 줄 |
| [#39](https://github.com/strawberryHunter/gmp-deviation-draft/pull/39) | Word 초안에서 제안 등급과 근거 목록이 다른 쪽으로 갈리지 않게 (CLI·웹). CLI: 표 뒤 빈 줄을 얇게, 부록은 한 쪽에. 미리보기 다시 그림 |
| [#40](https://github.com/strawberryHunter/gmp-deviation-draft/pull/40) | 문서: HANDOFF의 "사용자가 해야 할 일"을 지금 상태로 (브랜치 정리 끝, 포트폴리오 페이지에서 면접 준비를 분리, 저장 버튼 확인 2개) |
| [#41](https://github.com/strawberryHunter/gmp-deviation-draft/pull/41) | 문서: 저장소 공개 전환을 HANDOFF에 반영 (공개 후 확인한 것, 남은 선택 항목: 주제 태그·라이선스) |
| [#42](https://github.com/strawberryHunter/gmp-deviation-draft/pull/42) | MIT 라이선스 추가 (사용자 결정), README에 외부 구성 요소의 라이선스 안내 |
| [#43](https://github.com/strawberryHunter/gmp-deviation-draft/pull/43) | README 맨 위에 공개된 포트폴리오 페이지·브라우저 화면 링크, 실제 입력 시험 수 18 → 20 정정 |
| [#44](https://github.com/strawberryHunter/gmp-deviation-draft/pull/44) | HANDOFF: 실제 화면의 저장 버튼 두 개(Word, Word 전체 .zip)를 사용자가 확인 |
| [#45](https://github.com/strawberryHunter/gmp-deviation-draft/pull/45) | Python 3.10 미만이면 CLI와 pytest가 첫 줄에서 한 줄 안내 후 멈춤 (macOS 기본 python3 3.9.6에서 새로 받아 실행해 보고 찾음) |
| [#46](https://github.com/strawberryHunter/gmp-deviation-draft/pull/46) | 브라우저 화면: 빈 칸의 입력 예를 "예: QC 분석원"처럼 "예: "로 시작 (자동완성 ▼가 붙은 빈 발견자 칸이 이미 고른 값처럼 보였음), 화면 점검에 같은 규칙 추가, 게시본 V24 |
| [#47](https://github.com/strawberryHunter/gmp-deviation-draft/pull/47) | HANDOFF·DECISIONS 갱신 (#46) |
| [#48](https://github.com/strawberryHunter/gmp-deviation-draft/pull/48) | 브라우저 화면의 내보내기 요약표: 반복성 조회를 못 한 행에서 같은 줄의 "조회 안 함"·"반복 기준 미평가"와 겹치는 긴 문장을 근거 칸에서 뺌 (초안·복사·CSV는 CLI 문장 그대로), 게시본 V25 |
| [#49](https://github.com/strawberryHunter/gmp-deviation-draft/pull/49) | 번호 때문에 초안이 사라지거나 엉뚱한 곳에 쓰이던 결함: CLI는 대소문자만 다른 번호의 두 번째 양식을 거부(이전에는 macOS·Windows에서 앞 초안을 덮어씀), 파일 이름에 못 쓰는 글자는 파일 이름에서만 `_`로. 브라우저 화면은 이미 있는 번호를 직접 입력하면 번호 칸 아래 바로 표시하고 뒤의 초안을 막음. 실제 입력 시험에서 주석 뒤로 밀려 돌지 않던 확인 3개 복구, 게시본 V26 |
| [#50](https://github.com/strawberryHunter/gmp-deviation-draft/pull/50) | 브라우저 화면의 발견 일시를 쓰기 편하게: 브라우저 날짜 칸(입력한 `2026-11-25 14:20`·붙여넣기가 빈칸으로 남고 오전/오후를 따로 고르며 Tab 7번)을 글자 칸으로 바꿔 적힌 대로 입력·붙여넣기 (`2026. 11. 25. 오후 2:20` 포함, Tab 1번), 칸 아래에 바로 오류 표시. 없는 날짜·시각(2/30, 25:00)을 CLI처럼 거부. 게시본 V27 |
| [#51](https://github.com/strawberryHunter/gmp-deviation-draft/pull/51) | 브라우저 작성 화면: 커서가 간 칸이 아래 고정 막대·위 머리글에 가리지 않게 (1280×860에서 Tab으로 간 발견 일시가 칸 전체가 막대 뒤라 입력이 안 보였음, 약 30곳 중 PC 6·폰 6·키보드 열린 폰 11곳), 사건 경위·즉시 조치 칸이 글 길이만큼 늘어남 (14줄 경위가 4줄만 보였음). 실제 입력 시험에 PC 2개·폰 2개 크기의 Tab·Shift+Tab 칸마다 확인 추가, 게시본 V28 |
| [#52](https://github.com/strawberryHunter/gmp-deviation-draft/pull/52) | 브라우저 화면의 측정값 붙여넣기: Excel·Google Sheets에서 줄바꿈(Alt+Enter)이 든 셀은 따옴표로 감싸 복사되는데 줄마다 행으로 나눠, `3.40-⏎3.60` 셀 하나가 행 둘이 되고 실측값 3.62가 없던 행의 기준 칸에 들어갔음. 그런 셀은 한 칸으로 읽고 칸 안 줄바꿈은 띄어쓰기로, 다른 셀은 복사된 그대로. 엔진 테스트 1개, 실제 붙여넣기 시험에 같은 셀 추가, 게시본 V29 |
| [#53](https://github.com/strawberryHunter/gmp-deviation-draft/pull/53) | CLI: 필수 항목이 띄어쓰기만인 양식(`"   "`, 전각 공백, 탭, 줄바꿈만)을 누락으로 거부. 이전에는 제목·발견자가 빈 초안을 만들고 "초안 1건 · 거부 0건"으로 보고했고, 화면은 같은 값을 빠진 항목으로 봤음 (화면에서 덜 쓴 초안을 YAML로 내보내면 공백이 그대로 감). 공백 문자 기준을 화면(JavaScript trim)과 같게 하고 24가지 값으로 대조하는 테스트, 띄어쓰기만인 발견 일시는 누락 한 번만 표시. pytest 341 |
| [#54](https://github.com/strawberryHunter/gmp-deviation-draft/pull/54) | CLI가 글자가 아닌 양식 값에서 traceback으로 멈추던 결함: 선택 항목을 비움(`equipment_id:`·`category:`, 템플릿의 `''`를 지운 경우), `batch: [DS-26-0412, DS-26-0413]`, `title: true`, `parameters: x`. 측정값 `[3.62, 3.61]`은 초안 표에 `['3.62', '3.61']`. 빈 선택 항목은 빈 값으로, 글자가 아닌 값은 "큰따옴표로 감싸기" 안내와 함께 거부. 화면도 같은 값을 거부 (`true`를 글자 "true"로 받았음). 값 50가지 CLI·화면 판정 40 → 50 일치, traceback 9 → 0. pytest 354, 엔진 56, 게시본 V30 |
| [#55](https://github.com/strawberryHunter/gmp-deviation-draft/pull/55) | 브라우저 화면을 탭 두 개로 열고 저장을 켜면 초안이 사라지던 결함: 탭마다 자기 목록으로 저장분을 통째로 덮어써, 새 탭에서 쓴 초안이 아무것도 고치지 않은 옛 탭을 닫기만 해도 지워졌고(닫을 때 저장), 두 탭에서 각각 고치면 늦게 저장한 탭에 없는 초안이, 탭에만 보관하던 탭이 저장을 켜면 저장분 8건 중 7건이 사라졌음. 저장 전에 초안별로 합치고(나중에 고친 쪽 · 새로 만든 초안 · 지운 초안 구분), 다른 탭이 저장하면 목록을 바로 바꾸고, 열어 둔 초안이 지워지거나 고쳐지면 알림. 이력 파일·전체 지움·저장 끔도 탭 사이에서 따라감. 고치는 중에 생긴 두 탭의 끝없는 번갈아 쓰기(초당 약 3번)도 시험으로 막음. 엔진 58, 실제 입력 25, 게시본 V31 |
| [#56](https://github.com/strawberryHunter/gmp-deviation-draft/pull/56) | 양식의 사업장·설비가 이력과 표기만 다르면(`chr-03`, `Plant  A`, 전각) 반복 건 5건이 "건 없음"이 되고 제안이 MAJOR → MINOR로 말없이 내려가던 결함: 세는 방식은 글자 그대로 두고, 대소문자·전각·띄어쓰기·하이픈·숫자 앞 0만 다른 이력 건을 초안 4절·제안 근거·등급 옆·요약표·실행 화면에 따로 표시. 웹 화면은 그 목록과 '이력 표기로 바꾸기' 버튼. 14가지 표기 모두 "없음" → 표시, CLI·화면 4절 글자 그대로 일치. pytest 369, 엔진 60, 실제 입력 26, 게시본 V32 |
| [#57](https://github.com/strawberryHunter/gmp-deviation-draft/pull/57) | README 위에 48초 데모 영상(`docs/demo.gif`, `docs/demo.mp4`): 합성 예시 → 초안 열기 → 제안 등급과 근거 → 사람이 쓰는 판단 칸 → 미리보기 → Word 초안. 실제 페이지를 헤드리스 Chrome에서 조작해 찍음. 화면·엔진 코드 변경 없음. 함께 고친 것: 화면 테스트 한 줄(`web/tools/e2e.mjs` 요약표 행) — 예시 초안의 보고 기한이 2026-12-21 이라 그날부터 "D-DAY" · "D+n" 으로 뜨는데 테스트가 "D-n" 만 받아 2026-12-21 이후 CI 가 실패했음 |
| [#58](https://github.com/strawberryHunter/gmp-deviation-draft/pull/58) | README 의 데모 영상을 내림(`docs/demo.gif`, `docs/demo.mp4` 삭제). #57 에서 고친 테스트 한 줄은 그대로. 코드 변경 없음 |

## 3. 사용자가 해야 할 일 — Claude가 대신할 수 없는 것

위에서부터 중요한 순서입니다. 끝나면 Claude에게 결과를 알려 주세요.

- [ ] **⓪ (선택) 공개 저장소 꾸미기** — 저장소는 2026-11-27에 공개로 바뀌었습니다 (사용자가 전환). 로그인 없이 저장소·README·그림·ZIP 내려받기가 열리는 것, ZIP을 받아 매뉴얼대로 설치하고 실행하면 초안 4건이 나오는 것을 Claude가 확인했습니다. 남은 것은 선택입니다.
  - About(오른쪽 톱니)에 주제 태그 `gmp` `gxp` `deviation-management` `data-integrity` `quality-assurance` `python` 추가, 프로필에서 **Pin**
  - 공개 상태에서는 `CLAUDE.md`·이 문서·커밋 작성자(Claude)도 보입니다. 저장소 설정은 Claude가 바꿀 수 없습니다 (권한 장치가 막음)
- [x] **⓪-2 포트폴리오 페이지·브라우저 화면 공유** — 2026-11-30 사용자가 두 페이지 모두 링크 공유를 켬. 포트폴리오 페이지는 로그인하지 않은 시크릿 창에서 열리는 것을 사용자가 확인. README 맨 위에 두 링크를 넣음 (#43). 면접 준비 노트는 비공개 그대로 둠. (Claude 쪽 아티팩트 조회 정보는 링크 공유를 보여 주지 않으므로, 공개 여부는 시크릿 창으로 확인)

- [x] **⓪-3 웹 화면에서 저장 버튼 두 개 눌러 보기** — 2026-11-30 사용자가 공개된 "Deviation 초안 데스크"에서 ① 카드 → 내보내기 → Word, ② 왼쪽 메뉴 내보내기 → Word 전체 저장 (.zip)을 눌러 두 파일 모두 받아지는 것을 확인. (Claude 세션에는 claude.ai에 로그인된 브라우저 도구가 없어 그동안은 저장 기능 규격을 따르는 대역으로만 시험했음)

  1. 바로 볼 수 있는 렌더링 결과: [`sample_output/showcase/`](../sample_output/showcase/)의 PDF (Microsoft Word가 그린 것, A4). Word 원본이 필요하면 "프롬프트 A". 미리보기를 다시 만들 때는 `python scripts/make_showcase.py --word` (macOS + Word, PyMuPDF 또는 poppler 필요)
  2. 확인할 것: 모든 쪽 머리글의 빨간 "초안 — 승인 문서 아님" · 빈칸 노란 강조 · 한글이 맑은 고딕으로 보이는지
  3. 이상하면 화면 캡처를 Claude에게 보내기
- [ ] **② CI 결과 확인** — PR 화면 아래쪽 "Checks"가 초록색 ✅인지 봐 주세요. 빨간 ❌면 Claude에게 "CI 실패 고쳐줘"

- [ ] **③ (선택) 머지된 브랜치 자동 삭제 켜기** — 머지가 끝난 브랜치 39개는 Claude가 모두 지웠습니다 (2026-11-27, 지우기 전에 39개 전부 머지된 PR의 마지막 커밋과 같은지 대조. PR 화면의 Restore branch로 되살릴 수 있음). 지금 GitHub에는 `main`만 있습니다. 설정을 바꾸는 것은 권한 장치가 막아서, 앞으로는 Claude가 머지할 때마다 그 브랜치를 지웁니다. 자동으로 하려면 Settings → General → **Automatically delete head branches** 켜기.

## 4. 다음 작업 후보 — Claude에게 그대로 복사해서 보내는 프롬프트

### 프롬프트 A — 확인용 Word 초안 만들기
```
CLAUDE.md와 docs/HANDOFF.md를 읽고, 합성 샘플 3건(DEV-2026-2201~2203)의 Word 초안을
--today 2026-11-24 로 만들어서 파일로 보내줘. 확인할 것도 같이 알려줘.
```

### 프롬프트 B — 다른 SOP 반영 (포트폴리오 범위 밖, 참고용)
```
CLAUDE.md와 docs/HANDOFF.md를 읽고 시작해.
아래는 우리 회사 deviation SOP의 등급 정의 부분이야. 원문은 저장소에 넣지 말고,
docs/sop_mapping/Duke_COMM-PAS-013.md 와 같은 방식으로 조항별 매핑 문서와
config/rules.yaml 을 만들어줘. SOP에 없는 등급은 만들지 말고, 도구가 판단 못 하는 조항은
manual_checks 로 남겨. 애매한 해석은 DECISIONS.md 에 "확인 필요"로 적어.

SOP 번호/개정: <예: QA-SOP-012 Rev.05>
<등급 정의 부분 붙여넣기>
```

### 프롬프트 C — 다음 개선 (목적과 관계없이 유용, 위에서부터 권장)
```
CLAUDE.md와 docs/HANDOFF.md를 읽고, "다음 개선 후보" 중 맨 위 항목을 진행해줘.
```

**다음 개선 후보** (Claude가 끝낼 때마다 이 목록을 갱신, 포트폴리오 기준 우선순위)

- (선택) CLI와 화면의 판정 대조를 무작위 양식으로 넓히기 — 지금 CI는 합성 양식 8건을 대조합니다. 2026-12-01에 위험 답변·설비·유형·사업장·발견일·기준일을 바꾼 양식 800건을 한 번 대조해 800건 모두 같았습니다(등급·근거·반복 건·거부). 저장소에 넣으려면 기준값 파일이 커지므로 건수를 정해야 합니다.

- (선택) 이력 점검(`--check-history`)이 이력 **안의** 표기 차이도 경고 — 2026-12-02 PR #56은 양식과 이력 사이의 차이만 표시합니다. 이력에 `CHR-03`과 `chr-03`이 섞여 있으면 양식을 어느 쪽으로 적어도 일부는 세지 않고 따로 표시되므로, 이력을 내보낸 쪽에서 맞추는 편이 낫습니다.

써 보다가 새 약점이 보이면 여기에 적습니다.

- 일부러 하지 않은 것: 화면에서 임의의 규칙 파일(.yaml) 불러오기. 넣어 둔 규칙 두 벌만 CLI와 대조할 수 있음 (DECISIONS.md 2026-11-26).

## 5. 참고 문서
- 사용법: [`docs/USAGE.md`](USAGE.md)
- 판단 기록: [`DECISIONS.md`](../DECISIONS.md)
- SOP 매핑 예시: [`docs/sop_mapping/Duke_COMM-PAS-013.md`](sop_mapping/Duke_COMM-PAS-013.md), [`config/examples/`](../config/examples/)
