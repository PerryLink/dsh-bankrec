# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Локальный плагин банковской сверки для DeepSeek Harness: загружает CSV, CAMT.053/054/056 и MT940, выполняет сверку 1:1 (точная сумма, разница дат ≤3 дня), проверяет остатки CAMT и экспортирует Excel-рабочую книгу на 3 листа (`Bank / GL / Matches`).**

![Карточка результата dsh-bankrec](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## Обзор

`dsh-bankrec` загружает банковские выписки (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) и главную книгу CSV в локальное хранилище в целых центах с хэшами SHA-256. Плагин выполняет сверку 1:1 по точной сумме и окну ±3 дня, выводит несопоставленные строки, проверяет тождество `начальный остаток + операции = конечный остаток` для CAMT и формирует `.xlsx` (`Bank`, `GL`, `Matches`) без сети и без изменения исходных файлов.

> **Статус**: текущая версия `alpha` проверена на открытых синтетических наборах и не содержит данных реальных клиентов.

## Быстрый старт

1. Установите плагин:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. Проверьте регистрацию и запустите встроенный пример:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. Отправьте пример запроса в чат:

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![Вывод быстрого старта dsh-bankrec](docs/assets/quickstart.png)

Для удаления выполните `dsh plugin --profile <profile> remove dsh-bankrec`.

## Основные возможности

- **Многоформатная загрузка**: CSV, CAMT.053, CAMT.054 и MT940 в целых центах с SHA-256.
- **Точная сверка 1:1 и расхождения**: `bankrec_match` сопоставляет пары с одинаковым `amount_cents` в пределах ±3 дней и возвращает несопоставленные позиции обеих сторон.
- **Проверка CAMT, IBAN и CAMT.056**: проверка `opening + entries = closing`, валидация IBAN по ISO 13616 (mod-97) и просмотр запросов отмены CAMT.056 в режиме только чтения.
- **Рабочий файл Excel на 3 листа**: `bankrec_export` сохраняет `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx`.

## Как это работает

![Схема работы dsh-bankrec](docs/assets/dsh-bankrec-flow-v5-light.svg)

Операции банка и главной книги загружаются в локальные таблицы `transactions`. На этапе сверки пары 1:1 с равной суммой и разницей дат ≤3 дня фиксируются в `matches`, а расхождения остаются в открытых позициях перед проверкой остатков CAMT и экспортом `.xlsx`.

## Команды, инструменты и интерфейс

| Инструмент | Риск | Назначение |
| --- | --- | --- |
| `bankrec_ingest` | R1 локальная запись | Загрузка CSV банка или главной книги (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 локальная запись | Загрузка XML-выписок CAMT.053 |
| `bankrec_ingest_camt054` | R1 локальная запись | Загрузка уведомлений CAMT.054 |
| `bankrec_ingest_mt940` | R1 локальная запись | Загрузка выписок SWIFT MT940 |
| `bankrec_match` | R1 локальная запись | Сверка 1:1 (точная сумма, ≤3 дня) и вывод расхождений |
| `bankrec_reconcile_camt` | R0 только чтение | Проверка баланса CAMT (начальный + обороты = конечный) |
| `bankrec_export` | R1 локальная запись | Экспорт `.xlsx` с листами `Bank` / `GL` / `Matches` |
| `bankrec_iban_check` | R0 только чтение | Проверка IBAN по ISO 13616 (mod-97) |
| `bankrec_camt056_list` | R0 только чтение | Просмотр запросов отмены CAMT.056 без выполнения |

## Конфигурация

Ключи Schemastery не требуются. Подробности о `DSH_BANKREC_HOME` и входных форматах см. в [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## Границы безопасности, права и известные ограничения

- **Строго офлайн**: нулевая сетевая активность (без HTTP/DNS/WebSocket), без подключения к банкам, ERP и облаку, без изменения исходных файлов.
- **Граница хранения**: запись только в `$DSH_HOME/storages/dsh-bankrec` (переопределяется через `DSH_BANKREC_HOME`).
- **Область применения**: локальная подготовка рабочих документов; не создаёт проводки и не заменяет аудиторское заключение.

## Совместимость

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (совместимо с режимом PTC по умолчанию `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Зависимости времени выполнения**: `fast-xml-parser`, `fflate`, `zod`

## Расширение и продвинутое использование

Задайте `DSH_BANKREC_HOME` для изоляции тестового хранилища и запустите `node scripts/acceptance.mjs` для всех 11 приёмочных проверок на открытых/синтетических образцах.

## FAQ

- **Почему две операции с одинаковой суммой не сопоставились?**
  `bankrec_match` требует строго равного `amount_cents` и разницы дат ≤3 дня; расхождение на 1 цент или >3 дней переносится в несопоставленные.
- **Выполняет ли `bankrec_camt056_list` отмену транзакций?**
  Нет. Это инструмент R0 только для чтения, отображающий запросы отмены.
- **Что нужно для многосчётного файла CAMT?**
  Передайте `account_id` явно в `bankrec_reconcile_camt`.

## Экосистема и совместимость

Входит в локальную финансовую серию PerryLink вместе с `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection` и `dsh-finclose-workbench`. Полный каталог см. в [docs/family.md](docs/family.md).

## Разработка и лицензия

- Локальная проверка: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- Лицензия: Apache-2.0 (см. [LICENSE](LICENSE))
