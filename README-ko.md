# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness용 순수 로컬 은행 거래내역 대사 플러그인: CSV, CAMT.053/054/056, MT940 명세서를 수집하여 동일 금액·날짜 차이 ≤3일 기준 1:1 매칭을 수행하고 CAMT 잔액을 검증하며 `Bank / GL / Matches` 3시트 Excel 조서를 내보냅니다.**

![dsh-bankrec 도구 결과 카드](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## 개요

`dsh-bankrec`는 은행 명세서(CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940)와 총계정원장 CSV를 로컬 저장소에 수집하여 정수 센트와 SHA-256 해시로 관리합니다. 금액 완전 일치 및 ±3일 조건으로 1:1 매칭하고 양측 미결 항목을 반환하며, CAMT 기초+거래=기말 잔액 항등식을 검증한 뒤 `Bank`, `GL`, `Matches` 3개 시트의 `.xlsx` 조서를 내보냅니다. 외부 통신이나 원본 파일 변경은 전혀 없습니다.

> **상태 안내**: 현재 공개 합성 샘플 기반 `alpha` 단계이며 실제 고객 데이터를 포함하지 않습니다.

## 빠른 시작

1. 플러그인 설치:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. 등록 확인 및 내장 퀵스타트 실행:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. 대화에서 샘플 프롬프트 실행:

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![dsh-bankrec 퀵스타트 출력](docs/assets/quickstart.png)

제거하려면 `dsh plugin --profile <profile> remove dsh-bankrec`를 실행하세요.

## 핵심 기능

- **다중 포맷 명세서 수집**: CSV, CAMT.053, CAMT.054, MT940을 정수 센트 및 SHA-256 해시와 함께 수집합니다.
- **1:1 정확 매칭 및 미결 항목 추출**: `bankrec_match`가 동일 금액 및 ±3일 이내 항목을 1:1 매칭하고 양측 미매칭 행을 반환합니다.
- **CAMT 잔액 검증·IBAN 검증·CAMT.056 조회**: `opening + entries = closing` 검증, ISO 13616(mod-97) IBAN 검증, CAMT.056 취소 요청 읽기 전용 목록을 제공합니다.
- **3시트 Excel 조서**: `bankrec_export`가 `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx`를 생성합니다.

## 동작 원리

![dsh-bankrec 처리 흐름도](docs/assets/dsh-bankrec-flow-v5-light.svg)

은행 측(CSV / CAMT.053/054 / MT940)과 원장 측(CSV) 내역을 로컬 `transactions` 테이블에 저장하고, `amount_cents` 동일 및 날짜 차이 ≤3일 조건으로 `matches` 테이블에 1:1 기록합니다. 미매칭 항목은 예외로 보존되며 이후 CAMT 잔액 검증과 3시트 `.xlsx` 내보내기를 실행할 수 있습니다.

## 명령, 도구 및 UI

| 도구명 | 위험 등급 | 용도 |
| --- | --- | --- |
| `bankrec_ingest` | R1 로컬 쓰기 | 은행/원장 CSV(`date,amount[,reference]`) 수집 |
| `bankrec_ingest_camt` | R1 로컬 쓰기 | CAMT.053 XML 명세서 수집 |
| `bankrec_ingest_camt054` | R1 로컬 쓰기 | CAMT.054 입출금 통지 수집 |
| `bankrec_ingest_mt940` | R1 로컬 쓰기 | SWIFT MT940 텍스트 명세서 수집 |
| `bankrec_match` | R1 로컬 쓰기 | 동일 금액 + ≤3일 기준 1:1 매칭 및 미결 항목 반환 |
| `bankrec_reconcile_camt` | R0 읽기 전용 | CAMT 기초 + 거래 = 기말 잔액 검증 |
| `bankrec_export` | R1 로컬 쓰기 | `Bank` / `GL` / `Matches` 3시트 `.xlsx` 조서 내보내기 |
| `bankrec_iban_check` | R0 읽기 전용 | ISO 13616(mod-97) IBAN 검증 |
| `bankrec_camt056_list` | R0 읽기 전용 | CAMT.056 취소 요청 읽기 전용 조회(취소 실행 안 함) |

## 설정

별도 Schemastery 설정 키가 필요하지 않습니다. `DSH_BANKREC_HOME` 및 입력 형식은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## 보안 경계, 권한 및 알려진 제한

- **완전 오프라인**: HTTP / DNS / WebSocket 호출이 전혀 없으며 은행·ERP·클라우드에 연결하거나 원본 파일을 수정하지 않습니다.
- **저장 경계**: 모든 인덱스와 내보내기 파일은 `$DSH_HOME/storages/dsh-bankrec`(`DSH_BANKREC_HOME`으로 재정의 가능)에만 기록됩니다.
- **사용 범위**: 로컬 대사 조서 작성 보조용이며 자동 전표 처리나 감사 결론을 대체하지 않습니다.

## 호환성

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`(`0.4.1-alpha.1` PTC 기본 모드 지원)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **런타임 의존성**: `fast-xml-parser`, `fflate`, `zod`

## 확장 및 고급 사용

테스트 환경에서는 `DSH_BANKREC_HOME`으로 저장소를 격리하고 `node scripts/acceptance.mjs`로 공개 MIT CAMT.053/054/056, MT940 및 quickstart 11개 인수 검사를 실행할 수 있습니다.

## FAQ

- **금액이 같은데 매칭되지 않는 이유는 무엇인가요?**
  `bankrec_match`는 금액 완전 일치와 날짜 차이 ≤3일을 엄격히 요구합니다. 1센트 차이나 3일 초과는 미결 항목으로 분류됩니다.
- **`bankrec_camt056_list`가 실제로 거래 취소를 실행하나요?**
  아니요. R0 읽기 전용 도구로서 메시지의 취소 요청만 나열합니다.
- **다중 계좌 CAMT 파일의 잔액 검증 시 주의할 점은?**
  `bankrec_reconcile_camt` 호출 시 `account_id`를 명시적으로 전달해야 합니다.

## 생태계 및 상호운용성

PerryLink 로컬 재무 대사 제품군에 속하며 `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection`, `dsh-finclose-workbench`와 함께 동작합니다. 전체 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

- 로컬 검증: `pnpm run check`(`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- 라이선스: Apache-2.0([LICENSE](LICENSE))
